namespace WebsiteTmdt.Api.Dtos;

// Dùng cho danh sách và cho phần "nguồn" dưới câu trả lời của chatbot.
public class DocumentLinkDto
{
    // Tên file không có đuôi, ví dụ "chinh-sach-bao-mat".
    public required string Slug { get; set; }
    public required string Title { get; set; }
}

public class DocumentDto : DocumentLinkDto
{
    // Markdown đơn giản: chỉ có tiêu đề "##" và gạch đầu dòng "-".
    public required string Content { get; set; }
}
