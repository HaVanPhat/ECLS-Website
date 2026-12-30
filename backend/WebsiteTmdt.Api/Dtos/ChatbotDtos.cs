using System.ComponentModel.DataAnnotations;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Dtos;

public class FaqDto
{
    public required string Question { get; set; }
    public required string Answer { get; set; }
}

public class ChatbotRequest
{
    [Required(ErrorMessage = "Vui lòng nhập câu hỏi.")]
    [MaxLength(500, ErrorMessage = "Câu hỏi tối đa 500 ký tự.")]
    public string Message { get; set; } = "";

    // Các câu trước, cũ ở trên. Trình duyệt tự giữ và gửi lại, vì database không lưu cuộc trò chuyện.
    [MaxLength(10, ErrorMessage = "Chỉ gửi tối đa 10 câu gần nhất.")]
    public List<ChatbotHistoryItem> History { get; set; } = [];
}

public class ChatbotHistoryItem
{
    public const int MaxTextLength = 2000;

    // true là câu của khách, false là câu của chatbot.
    public bool IsFromUser { get; set; }

    [Required(ErrorMessage = "Câu trong lịch sử không được trống.")]
    [MaxLength(MaxTextLength, ErrorMessage = "Câu trong lịch sử tối đa 2000 ký tự.")]
    public string Text { get; set; } = "";
}

public class ChatbotReplyDto
{
    // Không bao giờ chứa thông tin đơn hàng. Câu này quay lại trong History ở lượt sau
    // và được gửi cho AI, nên đơn hàng phải nằm riêng ở Orders.
    public required string Text { get; set; }

    // false là AI đang lỗi hoặc hết lượt. Giao diện vẫn dùng được các câu hỏi thường gặp.
    public required bool IsAiAvailable { get; set; }

    // Sản phẩm vừa tìm được, để hiện thành thẻ bấm vào được. Giá luôn lấy từ database.
    public required List<ProductListItemDto> Products { get; set; }

    public required List<ChatbotOrderDto> Orders { get; set; }

    // Tài liệu AI đã đọc để trả lời, để khách mở ra kiểm tra lại.
    public required List<DocumentLinkDto> Documents { get; set; }
}

// Chỉ có trạng thái và tổng tiền, không có tên, số điện thoại hay địa chỉ.
public class ChatbotOrderDto
{
    public required int Id { get; set; }
    public required OrderStatus Status { get; set; }
    public required decimal TotalAmount { get; set; }
    public required DateTime CreatedAt { get; set; }
}
