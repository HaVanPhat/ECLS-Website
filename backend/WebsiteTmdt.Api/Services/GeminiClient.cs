using System.Text.Json;
using System.Text.Json.Nodes;

namespace WebsiteTmdt.Api.Services;

// Gọi Gemini của Google qua HTTP. Khóa nằm trong user-secrets và chỉ backend biết.
// Tài liệu: https://ai.google.dev/gemini-api/docs/function-calling
public class GeminiClient : IAiClient
{
    // Mỗi vòng là một lượt gọi, nên giới hạn để một câu hỏi không dùng hết gói miễn phí.
    private const int MaxRounds = 3;

    private readonly HttpClient _httpClient;
    private readonly ILogger<GeminiClient> _logger;
    private readonly string? _apiKey;

    // Dùng model đầu, bị quá tải hoặc hết lượt thì thử model kế tiếp.
    private readonly string[] _models;

    public GeminiClient(HttpClient httpClient, IConfiguration configuration, ILogger<GeminiClient> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
        _apiKey = configuration["Gemini:ApiKey"];
        _models = configuration.GetSection("Gemini:Models").Get<string[]>()!;
    }

    public async Task<AiAnswer?> AskAsync(
        string instructions,
        IReadOnlyList<AiMessage> messages,
        IReadOnlyList<AiTool> tools,
        Func<AiToolCall, Task<object?>> runTool)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
        {
            _logger.LogWarning("Chưa cài Gemini:ApiKey nên chatbot không trả lời được.");
            return null;
        }

        foreach (var model in _models)
        {
            try
            {
                return await AskModelAsync(model, instructions, messages, tools, runTool);
            }
            // Lần lượt là: lỗi mạng hoặc Gemini trả mã lỗi, quá thời gian chờ, nội dung trả về không đọc được.
            // Mã 429 là hết lượt miễn phí, 503 là model đang quá tải.
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                // Chỉ ghi lý do, không ghi câu hỏi của khách.
                _logger.LogWarning("Gemini, model {Model} lỗi: {Reason}", model, ex.Message);
            }
        }

        return null;
    }

    // Mỗi model bắt đầu lại từ câu hỏi, vì chữ ký của model này không dùng cho model khác được.
    private async Task<AiAnswer?> AskModelAsync(
        string model,
        string instructions,
        IReadOnlyList<AiMessage> messages,
        IReadOnlyList<AiTool> tools,
        Func<AiToolCall, Task<object?>> runTool)
    {
        var contents = new JsonArray();
        foreach (var message in messages)
        {
            contents.Add(CreateContent(
                message.IsFromUser ? "user" : "model", new JsonObject { ["text"] = message.Text }));
        }

        for (var round = 1; round <= MaxRounds; round++)
        {
            var content = await SendAsync(model, new JsonObject
            {
                ["systemInstruction"] = new JsonObject { ["parts"] = new JsonArray(new JsonObject { ["text"] = instructions }) },
                ["contents"] = contents.DeepClone(),
                ["tools"] = CreateTools(tools),
                // Câu hỏi mua hàng khá đơn giản, suy nghĩ ít thì trả lời nhanh hơn.
                ["generationConfig"] = new JsonObject
                {
                    ["thinkingConfig"] = new JsonObject { ["thinkingLevel"] = "low" }
                }
            });
            if (content?["parts"] is not JsonArray parts)
            {
                return null;
            }

            var calls = parts.Where(p => p?["functionCall"] != null).Select(p => p!["functionCall"]!).ToList();
            if (calls.Count == 0)
            {
                // Bỏ các phần "thought", là lời AI tự suy nghĩ chứ không phải câu trả lời.
                var text = string.Concat(parts
                    .Where(p => p?["thought"]?.GetValue<bool>() != true)
                    .Select(p => p?["text"]?.GetValue<string>())).Trim();
                return text == "" ? null : new AiAnswer(text);
            }

            // Phải gửi lại y nguyên phần AI vừa trả về, vì trong đó có chữ ký thoughtSignature.
            // Thiếu chữ ký thì Gemini báo lỗi 400.
            contents.Add(content.DeepClone());

            var results = new JsonArray();
            foreach (var call in calls)
            {
                var name = call["name"]!.GetValue<string>();
                var result = await runTool(new AiToolCall(name, call["args"] as JsonObject ?? []));
                if (result == null)
                {
                    return new AiAnswer(null);
                }

                var response = new JsonObject
                {
                    ["name"] = name,
                    ["response"] = new JsonObject { ["result"] = JsonSerializer.SerializeToNode(result, JsonSerializerOptions.Web) }
                };
                if (call["id"] != null)
                {
                    response["id"] = call["id"]!.DeepClone();
                }

                results.Add(new JsonObject { ["functionResponse"] = response });
            }

            contents.Add(new JsonObject { ["role"] = "user", ["parts"] = results });
        }

        _logger.LogWarning("Gemini gọi công cụ quá {MaxRounds} vòng mà chưa trả lời.", MaxRounds);
        return null;
    }

    private async Task<JsonNode?> SendAsync(string model, JsonObject body)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"v1beta/models/{model}:generateContent")
        {
            Content = JsonContent.Create(body)
        };
        // Khóa để ở header, không để trên địa chỉ, vì địa chỉ hay bị ghi vào log.
        request.Headers.Add("x-goog-api-key", _apiKey);

        using var response = await _httpClient.SendAsync(request);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadFromJsonAsync<JsonNode>();
        // Không có candidates là Gemini từ chối trả lời câu này.
        return json?["candidates"] is JsonArray { Count: > 0 } candidates ? candidates[0]?["content"] : null;
    }

    private static JsonObject CreateContent(string role, JsonObject part)
    {
        return new JsonObject { ["role"] = role, ["parts"] = new JsonArray(part) };
    }

    private static JsonArray CreateTools(IReadOnlyList<AiTool> tools)
    {
        var declarations = new JsonArray();
        foreach (var tool in tools)
        {
            declarations.Add(new JsonObject
            {
                ["name"] = tool.Name,
                ["description"] = tool.Description,
                ["parameters"] = tool.Parameters.DeepClone()
            });
        }

        return new JsonArray(new JsonObject { ["functionDeclarations"] = declarations });
    }
}
