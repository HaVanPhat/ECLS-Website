using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Hubs;

// Đường kết nối luôn mở giữa trình duyệt và server, nhờ vậy server tự báo được khi có tin mới,
// trình duyệt không phải hỏi lại liên tục. Hub này chỉ để server báo tin ra ngoài.
// Gửi tin, đọc tin vẫn đi qua ChatController, nên mọi kiểm tra quyền nằm ở một chỗ.
[Authorize(Roles = AppRoles.Staff)]
public class ChatHub : Hub
{
    public const string Url = "/hubs/chat";

    // Tên sự kiện mà frontend lắng nghe. Kèm theo là Id của cuộc trò chuyện vừa thay đổi.
    public const string ConversationChanged = "ConversationChanged";
}
