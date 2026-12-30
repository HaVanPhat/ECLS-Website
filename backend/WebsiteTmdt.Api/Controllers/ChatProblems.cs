using Microsoft.AspNetCore.Mvc;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Mã HTTP và câu báo cho từng kết quả lỗi, dùng chung cho hai controller chat.
public static class ChatProblems
{
    public static ObjectResult ToChatProblem(this ControllerBase controller, ChatResult result)
    {
        var (statusCode, detail) = result switch
        {
            ChatResult.NotFound => (StatusCodes.Status404NotFound,
                "Không tìm thấy cuộc trò chuyện, tin nhắn hoặc thành viên này."),
            ChatResult.InvalidUser => (StatusCodes.Status400BadRequest,
                "Chỉ chọn được nhân viên khác không bị khóa. Hãy chọn lại."),
            ChatResult.AdminOnly => (StatusCodes.Status403Forbidden,
                "Chỉ quản trị viên gửi được tin vào kênh Thông báo."),
            ChatResult.OtherUserInactive => (StatusCodes.Status409Conflict,
                "Người này đang bị khóa hoặc không còn là nhân viên nên không nhận được tin."),
            ChatResult.NotCreator => (StatusCodes.Status403Forbidden,
                "Chỉ người tạo nhóm làm được việc này."),
            ChatResult.CreatorCannotLeave => (StatusCodes.Status409Conflict,
                "Người tạo không rời nhóm được, chỉ có thể xóa cả nhóm."),
            ChatResult.GroupChanged => (StatusCodes.Status409Conflict,
                "Nhóm vừa thay đổi. Hãy tải lại rồi thử lại."),
            _ => throw new ArgumentOutOfRangeException(nameof(result), result, "Chưa có câu báo cho kết quả này.")
        };
        return controller.Problem(detail: detail, statusCode: statusCode);
    }
}
