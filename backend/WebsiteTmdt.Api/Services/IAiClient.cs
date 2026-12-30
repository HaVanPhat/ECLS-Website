using System.Text.Json.Nodes;

namespace WebsiteTmdt.Api.Services;

// Những gì chatbot cần ở một dịch vụ AI. Muốn đổi nhà cung cấp thì viết một class khác
// theo interface này, không phải sửa ChatbotService.
public interface IAiClient
{
    // AI đọc cuộc trò chuyện rồi trả lời. Khi cần dữ liệu, AI yêu cầu chạy một công cụ:
    // runTool chạy công cụ đó và trả kết quả cho AI viết tiếp. runTool trả null thì dừng luôn,
    // không gửi gì thêm cho AI.
    // Trả null khi dịch vụ lỗi, hết lượt hoặc chưa cài khóa.
    Task<AiAnswer?> AskAsync(
        string instructions,
        IReadOnlyList<AiMessage> messages,
        IReadOnlyList<AiTool> tools,
        Func<AiToolCall, Task<object?>> runTool);
}

public record AiMessage(bool IsFromUser, string Text);

// Parameters mô tả các tham số theo chuẩn JSON Schema.
public record AiTool(string Name, string Description, JsonObject Parameters);

public record AiToolCall(string Name, JsonObject Arguments);

// Text là null khi runTool đã yêu cầu dừng.
public record AiAnswer(string? Text);
