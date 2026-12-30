using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;

namespace WebsiteTmdt.Api.Hubs;

// Cho SignalR biết mỗi kết nối là của ai. Mặc định SignalR tìm tên dài của Microsoft,
// còn vé của mình ghi Id ở mục "sub".
public class UserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection)
    {
        return connection.User.FindFirstValue("sub");
    }
}
