using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Tests;

// Test chatbot qua API thật, chỉ thay máy chủ Gemini bằng máy chủ giả.
// Nhờ vậy test không tốn lượt miễn phí và xem được chính xác những gì đã gửi cho AI.
[Collection(nameof(DatabaseCollection))]
public class ChatbotTests : IDisposable
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TestDatabase _database;
    private readonly FakeGemini _gemini = new();
    private readonly ChatbotFactory _factory;

    public ChatbotTests(TestDatabase database)
    {
        _database = database;
        _factory = new ChatbotFactory(_gemini);
    }

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Faqs_AreReadableWithoutLoginAndWithoutAi()
    {
        var faqs = await _factory.CreateClient().GetFromJsonAsync<List<FaqDto>>("/api/chatbot/faqs");

        Assert.NotEmpty(faqs!);
        Assert.All(faqs!, f => Assert.False(string.IsNullOrWhiteSpace(f.Question) || string.IsNullOrWhiteSpace(f.Answer)));
        Assert.Empty(_gemini.Bodies);
    }

    [Fact]
    public async Task Ask_ReturnsAiTextWithoutThoughts()
    {
        _gemini.Reply("""{"text":"Đang suy nghĩ","thought":true},{"text":"Chào bạn!"}""");

        var reply = await AskAsync(_factory.CreateClient(), "Xin chào");

        Assert.Equal("Chào bạn!", reply.Text);
        Assert.True(reply.IsAiAvailable);
        Assert.Empty(reply.Products);
        // Khóa đi ở header, không nằm trên địa chỉ.
        Assert.Equal("khoa-test", _gemini.ApiKeys.Single());
        Assert.DoesNotContain("khoa-test", _gemini.Urls.Single());
    }

    [Fact]
    public async Task Ask_AboutProducts_SendsDatabaseDataBackToAi()
    {
        var word = await AddProductAsync(price: 123_000, stock: 7);
        _gemini.CallTool("search_products", $$"""{"keyword":"{{word}}"}""");
        _gemini.Reply("""{"text":"Có Chè cho bạn."}""");

        var reply = await AskAsync(_factory.CreateClient(), "Có chè không?");

        var card = Assert.Single(reply.Products);
        Assert.Equal(123_000, card.MinPrice);
        Assert.True(card.InStock);

        // Lượt gọi thứ hai: phần của AI giữ nguyên chữ ký, rồi tới kết quả lấy từ database.
        var contents = JsonNode.Parse(_gemini.Bodies[1])!["contents"]!.AsArray();
        Assert.Equal("chu-ky", contents[^2]!["parts"]![0]!["thoughtSignature"]!.GetValue<string>());
        var response = contents[^1]!["parts"]![0]!["functionResponse"]!;
        Assert.Equal("goi-1", response["id"]!.GetValue<string>());
        var variant = response["response"]!["result"]![0]!["variants"]![0]!;
        Assert.Equal(123_000, variant["price"]!.GetValue<decimal>());
        Assert.Equal(7, variant["stockQuantity"]!.GetValue<int>());
    }

    [Fact]
    public async Task ProductSearch_SkipsHiddenAndTooExpensive()
    {
        var hidden = await AddProductAsync(price: 10_000, hidden: true);
        var expensive = await AddProductAsync(price: 500_000);
        _gemini.CallTool("search_products", $$"""{"keyword":"{{hidden}}"}""");
        _gemini.CallTool("search_products", $$"""{"keyword":"{{expensive}}","maxPrice":200000}""");
        _gemini.Reply("""{"text":"Chưa có."}""");

        Assert.Empty((await AskAsync(_factory.CreateClient(), "Có không?")).Products);
    }

    [Fact]
    public async Task Documents_AreReadableWithoutLogin_AndUnknownReturns404()
    {
        var client = _factory.CreateClient();
        var list = await client.GetFromJsonAsync<List<DocumentLinkDto>>("/api/documents");

        Assert.NotEmpty(list!);
        foreach (var item in list!)
        {
            var document = await client.GetFromJsonAsync<DocumentDto>($"/api/documents/{item.Slug}");
            Assert.False(string.IsNullOrWhiteSpace(document!.Title) || document.Title.StartsWith('#'));
            Assert.False(string.IsNullOrWhiteSpace(document.Content));
        }

        // Không đọc được file nằm ngoài thư mục tài liệu.
        foreach (var slug in new[] { "khong-co", "..%2FFaqs", "..%2F..%2Fappsettings" })
        {
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/documents/{slug}")).StatusCode);
        }
    }

    [Fact]
    public async Task Ask_AboutPolicy_SendsDocumentToAiAndReturnsSource()
    {
        _gemini.CallTool("read_document", """{"slug":"chinh-sach-huy-don-doi-tra"}""");
        _gemini.Reply("""{"text":"Bạn hủy được khi đơn chưa giao."}""");

        var reply = await AskAsync(_factory.CreateClient(), "Chính sách hủy đơn thế nào?");

        Assert.Equal("chinh-sach-huy-don-doi-tra", Assert.Single(reply.Documents).Slug);
        // Lượt đầu AI đã thấy tên tài liệu để chọn, lượt sau mới nhận nội dung.
        Assert.Contains("chinh-sach-huy-don-doi-tra", ReadInstructions(_gemini.Bodies[0]));
        var result = JsonNode.Parse(_gemini.Bodies[1])!["contents"]!.AsArray()[^1]!["parts"]![0]!["functionResponse"]!["response"]!["result"]!;
        Assert.Contains("Đang giao", result["content"]!.GetValue<string>());
    }

    [Fact]
    public async Task Ask_AboutUnknownDocument_HasNoSource()
    {
        _gemini.CallTool("read_document", """{"slug":"../../appsettings"}""");
        _gemini.Reply("""{"text":"Website chưa có quy định này."}""");

        Assert.Empty((await AskAsync(_factory.CreateClient(), "Chính sách bảo hành?")).Documents);
    }

    [Fact]
    public async Task Orders_WithoutLoginOrAsStaff_AsksToLogIn()
    {
        foreach (var client in new[] { _factory.CreateClient(), await _factory.CreateClientWithRolesAsync(AppRoles.Staff) })
        {
            _gemini.CallTool("look_up_orders", "{}");
            var reply = await AskAsync(client, "Đơn của tôi đâu?");

            Assert.Contains("đăng nhập", reply.Text);
            Assert.Empty(reply.Orders);
        }
    }

    [Fact]
    public async Task Orders_OwnOrder_IsReturnedButNeverSentToAi()
    {
        var client = await _factory.CreateClientWithRolesAsync(AppRoles.Customer);
        var orderId = await AddOrderAsync(client);
        _gemini.CallTool("look_up_orders", $$"""{"orderId":{{orderId}}}""");

        var reply = await AskAsync(client, "Đơn của tôi tới đâu rồi?");

        var order = Assert.Single(reply.Orders);
        Assert.Equal(orderId, order.Id);
        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.Equal(98_765, order.TotalAmount);
        // Câu trả lời sẽ quay lại trong lịch sử ở lượt sau, nên cũng không được có thông tin đơn.
        Assert.DoesNotContain(orderId.ToString(), reply.Text);
        // Chỉ gọi AI một lần, không có lượt thứ hai mang kết quả tra cứu.
        var body = Assert.Single(_gemini.Bodies);
        Assert.DoesNotContain("98765", body);
        Assert.DoesNotContain("0912345678", body);
        Assert.DoesNotContain("Người dùng test", body);
    }

    [Fact]
    public async Task Orders_OfAnotherCustomer_LooksTheSameAsMissing()
    {
        var orderId = await AddOrderAsync(await _factory.CreateClientWithRolesAsync(AppRoles.Customer));
        var other = await _factory.CreateClientWithRolesAsync(AppRoles.Customer);

        _gemini.CallTool("look_up_orders", $$"""{"orderId":{{orderId}}}""");
        var stolen = await AskAsync(other, "Xem đơn này");
        _gemini.CallTool("look_up_orders", $$"""{"orderId":{{int.MaxValue}}}""");
        var missing = await AskAsync(other, "Xem đơn này");

        Assert.Empty(stolen.Orders);
        Assert.Contains("không tìm thấy", stolen.Text);
        Assert.Equal(missing.Text, stolen.Text);
    }

    [Fact]
    public async Task Ask_HidesPhoneAndEmail_AndKeepsHistoryOrder()
    {
        _gemini.Reply("""{"text":"Ừ."}""");

        await AskAsync(
            _factory.CreateClient(),
            "Gọi 0912 345 678 hoặc +84912345678, mail an@example.com, giá 200000 nhé",
            new ChatbotHistoryItem { IsFromUser = true, Text = "Số tôi là 0987.654.321" },
            new ChatbotHistoryItem { IsFromUser = false, Text = "Mình nghe đây" });

        var contents = JsonNode.Parse(_gemini.Bodies.Single())!["contents"]!.AsArray();
        Assert.Equal(["user", "model", "user"], contents.Select(c => c!["role"]!.GetValue<string>()));
        Assert.Equal("Số tôi là [số điện thoại]", contents[0]!["parts"]![0]!["text"]!.GetValue<string>());
        Assert.Equal(
            "Gọi [số điện thoại] hoặc [số điện thoại], mail [email] giá 200000 nhé",
            contents[2]!["parts"]![0]!["text"]!.GetValue<string>());
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests, "{}")]
    [InlineData(HttpStatusCode.OK, "không phải JSON")]
    [InlineData(HttpStatusCode.OK, """{"promptFeedback":{"blockReason":"SAFETY"}}""")]
    public async Task Ask_WhenAiFails_SaysSoInsteadOfCrashing(HttpStatusCode status, string body)
    {
        // Cả hai model đều lỗi.
        _gemini.Raw(status, body);
        _gemini.Raw(status, body);

        var reply = await AskAsync(_factory.CreateClient(), "Xin chào");

        Assert.False(reply.IsAiAvailable);
        Assert.NotEqual("", reply.Text);
    }

    [Fact]
    public async Task Ask_WhenFirstModelIsOverloaded_UsesTheNextModel()
    {
        // Model đầu đọc được tài liệu rồi mới quá tải: model sau phải hỏi lại từ đầu, không mang chữ ký cũ.
        _gemini.CallTool("read_document", """{"slug":"gioi-thieu"}""");
        _gemini.Raw(HttpStatusCode.ServiceUnavailable, "{}");
        _gemini.Reply("""{"text":"Chào bạn!"}""");

        var reply = await AskAsync(_factory.CreateClient(), "Xin chào");

        Assert.True(reply.IsAiAvailable);
        Assert.Equal("Chào bạn!", reply.Text);
        Assert.Equal(3, _gemini.Urls.Count);
        Assert.NotEqual(_gemini.Urls[1], _gemini.Urls[2]);
        Assert.DoesNotContain("chu-ky", _gemini.Bodies[2]);
    }

    [Fact]
    public async Task Ask_WhenAiKeepsCallingTools_StopsAfterThreeRounds()
    {
        for (var i = 0; i < 5; i++)
        {
            _gemini.CallTool("search_products", """{"keyword":"không-có-gì"}""");
        }

        Assert.False((await AskAsync(_factory.CreateClient(), "Tìm mãi")).IsAiAvailable);
        Assert.Equal(3, _gemini.Bodies.Count);
    }

    [Fact]
    public async Task Ask_WithoutApiKey_SaysUnavailableAndDoesNotCall()
    {
        using var factory = new ChatbotFactory(_gemini, apiKey: "");

        Assert.False((await AskAsync(factory.CreateClient(), "Xin chào")).IsAiAvailable);
        Assert.Empty(_gemini.Bodies);
    }

    [Fact]
    public async Task Ask_EmptyOrTooLong_Returns400()
    {
        var client = _factory.CreateClient();
        foreach (var message in new[] { "", "   ", new string('a', 501) })
        {
            var response = await client.PostAsJsonAsync("/api/chatbot/messages", new { message });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        Assert.Empty(_gemini.Bodies);
    }

    [Fact]
    public async Task Ask_TooManyTimes_Returns429ButFaqsStillWork()
    {
        using var factory = new ChatbotFactory(_gemini, requestsPerMinute: 2);
        var client = factory.CreateClient();
        _gemini.Reply("""{"text":"Một"}""");
        _gemini.Reply("""{"text":"Hai"}""");
        await AskAsync(client, "Một");
        await AskAsync(client, "Hai");

        var third = await client.PostAsJsonAsync("/api/chatbot/messages", new { message = "Ba" });

        Assert.Equal(HttpStatusCode.TooManyRequests, third.StatusCode);
        Assert.Contains("chờ một phút", (await third.Content.ReadFromJsonAsync<JsonNode>())!["detail"]!.GetValue<string>());
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/chatbot/faqs")).StatusCode);
    }

    private static string ReadInstructions(string body)
    {
        return JsonNode.Parse(body)!["systemInstruction"]!["parts"]![0]!["text"]!.GetValue<string>();
    }

    private static async Task<ChatbotReplyDto> AskAsync(
        HttpClient client, string message, params ChatbotHistoryItem[] history)
    {
        var response = await client.PostAsJsonAsync("/api/chatbot/messages", new { message, history });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ChatbotReplyDto>(JsonOptions))!;
    }

    // Tên là chữ ngẫu nhiên, để chỉ tìm thấy đúng sản phẩm của test này.
    private async Task<string> AddProductAsync(decimal price, int stock = 10, bool hidden = false)
    {
        var name = Guid.NewGuid().ToString("N");
        var variantId = await _database.AddVariantAsync(price, stock, productHidden: hidden);
        await using var db = _database.CreateContext();
        var variant = await db.ProductVariants.FindAsync(variantId);
        (await db.Products.FindAsync(variant!.ProductId))!.Name = name;
        await db.SaveChangesAsync();
        return name;
    }

    private async Task<int> AddOrderAsync(HttpClient client)
    {
        // Mã tài khoản nằm trong vé đăng nhập.
        var token = new JwtSecurityTokenHandler().ReadJwtToken(client.DefaultRequestHeaders.Authorization!.Parameter);
        await using var db = _database.CreateContext();
        var order = new Order
        {
            CustomerId = int.Parse(token.Subject),
            Status = OrderStatus.Pending,
            ReceiverName = "Người dùng test",
            ReceiverPhone = "0912345678",
            ReceiverAddress = "Phường Test",
            Subtotal = 98_765,
            TotalAmount = 98_765
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return order.Id;
    }

    private class ChatbotFactory(FakeGemini gemini, string apiKey = "khoa-test", int requestsPerMinute = 1000) : ApiFactory
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("Gemini:ApiKey", apiKey);
            builder.UseSetting("Chatbot:RequestsPerMinute", requestsPerMinute.ToString());
            builder.ConfigureTestServices(services => services
                .AddHttpClient<IAiClient, GeminiClient>()
                .ConfigurePrimaryHttpMessageHandler(() => gemini));
        }
    }

    // Trả lần lượt các câu đã xếp sẵn và ghi lại những gì nhận được.
    private class FakeGemini : HttpMessageHandler
    {
        private readonly Queue<(HttpStatusCode Status, string Body)> _replies = new();

        public List<string> Bodies { get; } = [];
        public List<string> Urls { get; } = [];
        public List<string> ApiKeys { get; } = [];

        public void Raw(HttpStatusCode status, string body) => _replies.Enqueue((status, body));

        public void Reply(string parts) =>
            Raw(HttpStatusCode.OK, $$$"""{"candidates":[{"content":{"role":"model","parts":[{{{parts}}}]}}]}""");

        public void CallTool(string name, string args) =>
            Reply($$$"""{"functionCall":{"id":"goi-1","name":"{{{name}}}","args":{{{args}}}},"thoughtSignature":"chu-ky"}""");

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Urls.Add(request.RequestUri!.ToString());
            ApiKeys.Add(request.Headers.GetValues("x-goog-api-key").Single());
            Bodies.Add(await request.Content!.ReadAsStringAsync(cancellationToken));
            var (status, body) = _replies.Dequeue();
            return new HttpResponseMessage(status)
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            };
        }
    }
}
