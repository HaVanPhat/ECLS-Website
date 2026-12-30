using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Dtos;

namespace WebsiteTmdt.Api.Services;

// Chatbot bán hàng. AI chỉ hiểu câu hỏi và viết câu trả lời, còn dữ liệu luôn do backend lấy từ database.
// Chatbot không đặt hàng, không thêm vào giỏ và không lưu cuộc trò chuyện.
public partial class ChatbotService
{
    private const string SearchProductsTool = "search_products";
    private const string ReadDocumentTool = "read_document";
    private const string LookUpOrdersTool = "look_up_orders";
    private const int MaxOrders = 3;

    private const string UnavailableText =
        "Trợ lý đang tạm nghỉ nên chưa trả lời được. Bạn xem các câu hỏi thường gặp hoặc thử lại sau nhé.";

    private readonly AppDbContext _db;
    private readonly IAiClient _aiClient;
    private readonly ProductService _productService;
    private readonly OrderService _orderService;
    private readonly FaqStore _faqStore;
    private readonly DocumentStore _documentStore;

    public ChatbotService(
        AppDbContext db,
        IAiClient aiClient,
        ProductService productService,
        OrderService orderService,
        FaqStore faqStore,
        DocumentStore documentStore)
    {
        _db = db;
        _aiClient = aiClient;
        _productService = productService;
        _orderService = orderService;
        _faqStore = faqStore;
        _documentStore = documentStore;
    }

    // customerId là null khi chưa đăng nhập, hoặc là nhân viên.
    public async Task<ChatbotReplyDto> ReplyAsync(ChatbotRequest request, int? customerId)
    {
        var reply = new ChatbotReplyDto { Text = "", IsAiAvailable = true, Products = [], Orders = [], Documents = [] };
        var messages = request.History
            .Select(h => new AiMessage(h.IsFromUser, HidePersonalData(h.Text)))
            .Append(new AiMessage(true, HidePersonalData(request.Message)))
            .ToList();

        string? orderText = null;
        var answer = await _aiClient.AskAsync(await CreateInstructionsAsync(), messages, Tools, async call =>
        {
            switch (call.Name)
            {
                case SearchProductsTool:
                    var products = await _productService.SearchForChatbotAsync(
                        GetText(call, "keyword"), GetText(call, "category"), GetNumber(call, "maxPrice"));
                    // AI có thể tìm vài lần, chỉ giữ kết quả của lần cuối có hàng.
                    if (products.Count > 0)
                    {
                        reply.Products = products.Select(p => p.Card).ToList();
                    }

                    return products.Select(p => p.ForAi).ToList();

                case ReadDocumentTool:
                    var document = _documentStore.Find(GetText(call, "slug"));
                    if (document == null)
                    {
                        return new { error = "Không có tài liệu này." };
                    }

                    if (reply.Documents.All(d => d.Slug != document.Slug))
                    {
                        reply.Documents.Add(new DocumentLinkDto { Slug = document.Slug, Title = document.Title });
                    }

                    return new { document.Title, document.Content };

                case LookUpOrdersTool:
                    orderText = await LookUpOrdersAsync(reply, customerId, (int?)GetNumber(call, "orderId"));
                    // Dừng ở đây: thông tin đơn trả thẳng cho khách, không gửi cho AI.
                    return null;

                default:
                    return new { error = "Không có công cụ này." };
            }
        });

        if (answer == null)
        {
            reply.IsAiAvailable = false;
            reply.Products = [];
            reply.Documents = [];
            reply.Text = UnavailableText;
            return reply;
        }

        if (orderText != null)
        {
            reply.Products = [];
            reply.Documents = [];
        }

        reply.Text = orderText ?? answer.Text!;
        // Câu này sẽ quay lại trong History, dài quá giới hạn ở đó thì lượt hỏi sau bị từ chối.
        if (reply.Text.Length > ChatbotHistoryItem.MaxTextLength)
        {
            reply.Text = reply.Text[..ChatbotHistoryItem.MaxTextLength];
        }

        return reply;
    }

    // Câu trả về cố ý không có mã đơn, trạng thái hay số tiền. Xem ghi chú ở ChatbotReplyDto.Text.
    private async Task<string> LookUpOrdersAsync(ChatbotReplyDto reply, int? customerId, int? orderId)
    {
        if (customerId == null)
        {
            return "Bạn đăng nhập bằng tài khoản khách hàng thì mình mới tra cứu đơn giúp được nhé.";
        }

        if (orderId != null)
        {
            // Chỉ tìm trong đơn của chính khách. Đơn của người khác cũng báo là không tìm thấy.
            var order = await _orderService.GetByIdAsync(customerId.Value, orderId.Value);
            if (order == null)
            {
                return "Mình không tìm thấy đơn này trong tài khoản của bạn.";
            }

            reply.Orders =
            [
                new ChatbotOrderDto
                {
                    Id = order.Id, Status = order.Status, TotalAmount = order.TotalAmount, CreatedAt = order.CreatedAt
                }
            ];
            return "Đây là đơn hàng bạn hỏi.";
        }

        var latest = await _orderService.GetListAsync(customerId.Value, new OrderQuery { PageSize = MaxOrders });
        reply.Orders = latest.Items.Select(o => new ChatbotOrderDto
        {
            Id = o.Id, Status = o.Status, TotalAmount = o.TotalAmount, CreatedAt = o.CreatedAt
        }).ToList();
        return reply.Orders.Count == 0 ? "Bạn chưa có đơn hàng nào." : "Đây là các đơn hàng gần nhất của bạn.";
    }

    private async Task<string> CreateInstructionsAsync()
    {
        var categories = await _db.Categories.OrderBy(c => c.Name).Select(c => c.Name).ToListAsync();
        var faqs = string.Join("\n", _faqStore.Items.Select(f => $"- Hỏi: {f.Question} Đáp: {f.Answer}"));

        var documents = string.Join("\n", _documentStore.Items.Select(d => $"- {d.Slug}: {d.Title}"));

        return $"""
            Bạn là trợ lý bán hàng trên website của ECLS. Xưng "mình", gọi khách là "bạn".
            Trả lời bằng tiếng Việt, tối đa 4 câu, thân thiện, chỉ dùng chữ thường, không dùng Markdown.

            Quy tắc:
            - Khách hỏi về sản phẩm, giá, còn hàng hay cần gợi ý thì phải gọi {SearchProductsTool}. Chỉ nói về sản phẩm có trong kết quả. Không tự nghĩ ra sản phẩm, giá, tồn kho, công dụng, chứng nhận hay khuyến mãi.
            - Tìm không thấy thì thử lại một lần với từ khóa ngắn hơn hoặc danh mục gần nhất. Vẫn không có thì nói là chưa có.
            - Khách hỏi về đơn hàng đã đặt của họ thì gọi {LookUpOrdersTool}. Khách hỏi cách đặt hay cách hủy thì dùng phần câu hỏi thường gặp.
            - Khách hỏi về chính sách, hướng dẫn hoặc thông tin website mà phần câu hỏi thường gặp chưa đủ thì gọi {ReadDocumentTool}. Chỉ trả lời theo tài liệu, tài liệu không ghi thì nói là website chưa có quy định, không tự đặt ra chính sách.
            - Bạn không đặt hàng và không thêm vào giỏ được. Khách muốn mua thì mời họ bấm vào sản phẩm.
            - Không có thông tin thì nói là mình không biết. Câu hỏi không liên quan tới mua hàng thì từ chối nhẹ nhàng.
            - Không hỏi tên, số điện thoại, địa chỉ hay mật khẩu của khách.

            Danh mục đang có: {string.Join(", ", categories)}.

            Tài liệu và chính sách đọc được, viết theo dạng mã: tên.
            {documents}

            Câu hỏi thường gặp:
            {faqs}
            """;
    }

    private static readonly AiTool[] Tools =
    [
        new(SearchProductsTool, "Tìm sản phẩm đang bán, trả về tên, mô tả, giá và số lượng còn lại.", new JsonObject
        {
            ["type"] = "object",
            ["properties"] = new JsonObject
            {
                ["keyword"] = CreateParameter("string", "Từ khóa ngắn một hoặc hai từ, ví dụ: chè. Bỏ trống để xem mọi sản phẩm."),
                ["category"] = CreateParameter("string", "Tên danh mục, lấy đúng trong danh sách danh mục đang có."),
                ["maxPrice"] = CreateParameter("number", "Giá cao nhất, tính bằng đồng.")
            }
        }),
        new(ReadDocumentTool, "Đọc một tài liệu hoặc chính sách của website.", new JsonObject
        {
            ["type"] = "object",
            ["properties"] = new JsonObject
            {
                ["slug"] = CreateParameter("string", "Mã tài liệu, lấy đúng trong danh sách tài liệu.")
            },
            ["required"] = new JsonArray("slug")
        }),
        new(LookUpOrdersTool, "Tra cứu đơn hàng đã đặt của chính khách đang hỏi.", new JsonObject
        {
            ["type"] = "object",
            ["properties"] = new JsonObject
            {
                ["orderId"] = CreateParameter("integer", "Mã đơn nếu khách có nói. Bỏ trống để xem các đơn gần nhất.")
            }
        })
    ];

    private static JsonObject CreateParameter(string type, string description)
    {
        return new JsonObject { ["type"] = type, ["description"] = description };
    }

    // AI đôi khi gửi sai kiểu, ví dụ số ở dạng chữ. Khi đó coi như không có, không để chatbot bị lỗi.
    private static string? GetText(AiToolCall call, string name)
    {
        return call.Arguments[name] is JsonValue value && value.TryGetValue<string>(out var text) ? text : null;
    }

    private static decimal? GetNumber(AiToolCall call, string name)
    {
        return call.Arguments[name] is JsonValue value
            && value.TryGetValue<decimal>(out var number)
            && number is > 0 and <= int.MaxValue
                ? number
                : null;
    }

    // Khách có thể tự gõ số điện thoại hoặc email. Che đi trước khi gửi ra ngoài.
    // Tên và địa chỉ thì không nhận ra chắc chắn được, nên giao diện phải nhắc khách đừng nhập.
    private static string HidePersonalData(string text)
    {
        return PhoneRegex().Replace(EmailRegex().Replace(text, "[email]"), "[số điện thoại]");
    }

    [GeneratedRegex(@"[^\s@]+@[^\s@]+\.[^\s@]+")]
    private static partial Regex EmailRegex();

    // Bắt đầu bằng 0 hoặc +84, có thể có dấu cách, chấm, gạch ngang ở giữa.
    [GeneratedRegex(@"(?<!\d)(?:\+?84|0)(?:[\s.\-]?\d){9}(?!\d)")]
    private static partial Regex PhoneRegex();
}
