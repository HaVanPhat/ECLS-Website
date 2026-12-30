namespace WebsiteTmdt.Api.Services;

// Kết quả của thao tác chat, để controller chọn mã HTTP và câu báo.
public enum ChatResult
{
    Success,
    // Không có cuộc trò chuyện này, hoặc người gọi không phải thành viên.
    NotFound,
    // Người được chọn là khách, đang bị khóa hoặc là chính mình.
    InvalidUser,
    // Kênh Thông báo chỉ quản trị viên gửi được.
    AdminOnly,
    // Người kia không còn là nhân viên hoặc đang bị khóa.
    OtherUserInactive
}
