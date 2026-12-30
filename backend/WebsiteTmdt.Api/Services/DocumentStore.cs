using WebsiteTmdt.Api.Dtos;

namespace WebsiteTmdt.Api.Services;

// Đọc tài liệu và chính sách công khai trong Data/Documents một lần lúc khởi động.
// Thêm tài liệu: tạo file .md trong thư mục đó, dòng đầu là "# Tên tài liệu", rồi chạy lại API.
// Chỉ để ở đây những gì ai cũng được đọc, vì chatbot trả lời cả người chưa đăng nhập.
public class DocumentStore
{
    public IReadOnlyList<DocumentDto> Items { get; }

    public DocumentStore(IWebHostEnvironment environment)
    {
        var folder = Path.Combine(environment.ContentRootPath, "Data", "Documents");
        Items = Directory.GetFiles(folder, "*.md").Order().Select(Read).ToList();
    }

    // Tìm trong danh sách đã đọc sẵn, không ghép slug vào đường dẫn,
    // nên không ai dùng slug để đọc file khác trên máy chủ được.
    public DocumentDto? Find(string? slug)
    {
        return Items.FirstOrDefault(d => d.Slug == slug);
    }

    private static DocumentDto Read(string path)
    {
        var parts = File.ReadAllText(path).ReplaceLineEndings("\n").Split('\n', 2);
        return new DocumentDto
        {
            Slug = Path.GetFileNameWithoutExtension(path),
            Title = parts[0].TrimStart('#', ' '),
            Content = parts.Length > 1 ? parts[1].Trim() : ""
        };
    }
}
