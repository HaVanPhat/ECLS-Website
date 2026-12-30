using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using WebsiteTmdt.Api.Controllers;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Hubs;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

// Đăng ký DbContext để controller và service nhận được qua constructor.
// Địa chỉ database lấy từ cấu hình, nhờ vậy đổi sang cloud không phải sửa code.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Identity lo việc lưu tài khoản, băm mật khẩu và vai trò.
builder.Services.AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        // Để trống là không giới hạn ký tự, vì tên đăng nhập là email và đã được kiểm tra ở DTO.
        options.User.AllowedUserNameCharacters = "";

        // Chỉ đòi độ dài: dễ nhớ hơn so với bắt có chữ hoa, số và ký tự đặc biệt.
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;

        // Chống dò mật khẩu: sai 5 lần thì khóa tạm 5 phút.
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    })
    .AddRoles<IdentityRole<int>>()
    .AddEntityFrameworkStores<AppDbContext>();

// Đọc vé JWT ở mỗi request để biết ai đang gọi và có vai trò gì.
// Vé sai chữ ký, sai nơi cấp hoặc hết hạn thì coi như chưa đăng nhập.
var signingKey = AuthService.GetSigningKey(builder.Configuration);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Giữ nguyên tên "sub" và "role" trong vé, không đổi sang tên dài của Microsoft.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = AuthService.TokenIssuer,
            ValidAudience = AuthService.TokenIssuer,
            IssuerSigningKey = signingKey,
            NameClaimType = "sub",
            RoleClaimType = "role"
        };
        // Vé đúng rồi vẫn phải xem tài khoản có bị khóa, bị đổi vai trò hay đã đổi mật khẩu không. Nếu có thì API trả 401 như chưa đăng nhập.
        options.Events = new JwtBearerEvents
        {
            // Trình duyệt không gắn được vé vào header khi mở kết nối SignalR, nên vé nằm trên địa chỉ.
            // Chỉ nhận kiểu này ở đường chat, các API khác vẫn phải gửi vé trong header.
            OnMessageReceived = context =>
            {
                if (context.HttpContext.Request.Path.StartsWithSegments(ChatHub.Url))
                {
                    context.Token = context.Request.Query["access_token"];
                }

                return Task.CompletedTask;
            },
            OnTokenValidated = async context =>
            {
                var authService = context.HttpContext.RequestServices.GetRequiredService<AuthService>();
                var userId = int.Parse(context.Principal!.FindFirstValue("sub")!);
                var tokenRoles = context.Principal!.FindAll("role").Select(c => c.Value);
                var tokenStamp = context.Principal!.FindFirstValue(AuthService.StampClaim);
                if (!await authService.CanUseTokenAsync(userId, tokenStamp, tokenRoles))
                {
                    context.Fail("Tài khoản đã bị khóa, bị đổi vai trò, đã đổi mật khẩu hoặc không còn tồn tại.");
                }
            }
        };
    });

// Scoped: mỗi request có một bản service riêng, cùng vòng đời với DbContext mà nó dùng.
builder.Services.AddScoped<CategoryService>();
builder.Services.AddScoped<ProductService>();
builder.Services.AddScoped<ProductManagementService>();
// Singleton: dùng chung một bản, vì các class này chỉ giữ tên thư mục chứa file.
builder.Services.AddSingleton<ProductImageStorage>();
builder.Services.AddSingleton<AvatarStorage>();
builder.Services.AddSingleton<TaskFileStorage>();
builder.Services.AddScoped<AddressService>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddScoped<OrderManagementService>();
builder.Services.AddScoped<RevenueService>();
builder.Services.AddScoped<AccountManagementService>();
builder.Services.AddScoped<WorkTaskService>();
builder.Services.AddScoped<ChatService>();
builder.Services.AddScoped<ChatGroupService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<ProfileService>();
builder.Services.AddScoped<ActivityService>();
// ActivityLogger cần biết request đang chạy là của ai, AddHttpContextAccessor cung cấp thông tin đó.
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ActivityLogger>();
builder.Services.AddScoped<IGoogleTokenVerifier, GoogleTokenVerifier>();

// Dịch vụ đổi tọa độ thành địa chỉ. AddHttpClient lo việc tạo và dùng lại kết nối.
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<GeocodingService>(client =>
{
    client.BaseAddress = new Uri("https://nominatim.openstreetmap.org/");
    client.Timeout = TimeSpan.FromSeconds(10);
    // Nominatim bắt buộc ghi rõ ứng dụng nào đang gọi.
    client.DefaultRequestHeaders.UserAgent.ParseAdd("WebsiteTmdtLogisticsDemo/1.0");
});

// SignalR giữ kết nối luôn mở để báo có tin nhắn mới. Có sẵn trong ASP.NET Core, không phải cài thêm.
builder.Services.AddSignalR();
builder.Services.AddSingleton<IUserIdProvider, UserIdProvider>();

// Chatbot. Khóa Gemini lấy từ user-secrets, chưa cài thì API vẫn chạy và chatbot báo đang nghỉ.
builder.Services.AddSingleton<FaqStore>();
builder.Services.AddSingleton<DocumentStore>();
builder.Services.AddScoped<ChatbotService>();
builder.Services.AddHttpClient<IAiClient, GeminiClient>(client =>
{
    client.BaseAddress = new Uri("https://generativelanguage.googleapis.com/");
    // Mỗi model chờ tối đa chừng này, quá thì chuyển sang model dự phòng.
    client.Timeout = TimeSpan.FromSeconds(15);
});

// Ai cũng hỏi chatbot được, nên giới hạn số lượt mỗi phút để một người không dùng hết gói miễn phí.
// Đã đăng nhập thì đếm theo tài khoản, chưa thì đếm theo địa chỉ mạng.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
        await Results.Problem(
                detail: "Bạn hỏi hơi nhanh, hãy chờ một phút rồi hỏi tiếp nhé.",
                statusCode: StatusCodes.Status429TooManyRequests)
            .ExecuteAsync(context.HttpContext);
    options.AddPolicy(ChatbotController.RateLimitPolicy, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirstValue("sub") ?? $"ip:{context.Connection.RemoteIpAddress}",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = builder.Configuration.GetValue<int>("Chatbot:RequestsPerMinute"),
                Window = TimeSpan.FromMinutes(1)
            }));
});

// Trả trạng thái đơn bằng chữ ("Pending") thay vì số, để frontend dễ đọc.
builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi(options =>
    // Khai báo API dùng vé JWT, nhờ vậy Swagger hiện nút Authorize để dán vé vào.
    options.AddDocumentTransformer((document, _, _) =>
    {
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT"
        };
        document.Security =
        [
            new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference("Bearer", document)] = [] }
        ];
        return Task.CompletedTask;
    }));

var app = builder.Build();

// Lúc khởi động chưa có request nào, nên phải tự tạo scope để lấy DbContext.
using (var scope = app.Services.CreateScope())
{
    await AccountSeeder.SeedAsync(scope.ServiceProvider);

    if (app.Environment.IsDevelopment())
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await SampleDataSeeder.SeedAsync(db);
        await SampleCatalogSeeder.SeedAsync(
            db,
            scope.ServiceProvider.GetRequiredService<ProductImageStorage>(),
            Path.Combine(app.Environment.ContentRootPath, "Data", "SampleImages"));
    }
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Trang /swagger để xem và bấm thử API ngay trên trình duyệt.
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "WebsiteTmdt API"));
}

app.UseHttpsRedirection();

// Trả file ảnh sản phẩm khi trình duyệt xin địa chỉ /uploads/products/... Ai cũng xem được ảnh.
app.UseStaticFiles(new StaticFileOptions
{
    RequestPath = ProductImageStorage.BaseUrl,
    FileProvider = app.Services.GetRequiredService<ProductImageStorage>().FileProvider
});
// Ảnh đại diện cũng vậy, nằm ở /uploads/avatars/...
app.UseStaticFiles(new StaticFileOptions
{
    RequestPath = AvatarStorage.BaseUrl,
    FileProvider = app.Services.GetRequiredService<AvatarStorage>().FileProvider
});

// Phải theo thứ tự này: biết là ai trước, rồi mới xét được quyền.
app.UseAuthentication();
app.UseAuthorization();
// Đặt sau UseAuthentication để biết ai đang hỏi mà đếm.
app.UseRateLimiter();

app.MapControllers();
// Vé hết hạn thì đóng kết nối luôn, giống như API trả 401.
app.MapHub<ChatHub>(ChatHub.Url, options => options.CloseOnAuthenticationExpiration = true);

app.Run();
