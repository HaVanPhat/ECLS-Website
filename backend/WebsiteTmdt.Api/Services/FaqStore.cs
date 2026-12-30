using System.Text.Json;
using WebsiteTmdt.Api.Dtos;

namespace WebsiteTmdt.Api.Services;

// Đọc câu hỏi thường gặp từ Data/Faqs.json một lần lúc khởi động.
// Muốn sửa câu trả lời thì sửa file đó rồi chạy lại API.
public class FaqStore
{
    public IReadOnlyList<FaqDto> Items { get; }

    public FaqStore(IWebHostEnvironment environment)
    {
        var json = File.ReadAllText(Path.Combine(environment.ContentRootPath, "Data", "Faqs.json"));
        Items = JsonSerializer.Deserialize<List<FaqDto>>(json, JsonSerializerOptions.Web)!;
    }
}
