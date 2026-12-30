using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Chat nội bộ: chat riêng và kênh Thông báo. Khách không gọi được.
[Authorize(Roles = AppRoles.Staff)]
[ApiController]
[Route("api/admin/chat")]
public class AdminChatController : ControllerBase
{
    private readonly ChatService _chatService;

    public AdminChatController(ChatService chatService)
    {
        _chatService = chatService;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue("sub")!);
    private bool IsAdmin => User.IsInRole(AppRoles.Admin);

    [HttpGet("conversations")]
    public async Task<ActionResult<List<ConversationDto>>> GetConversations()
    {
        return await _chatService.GetConversationsAsync(CurrentUserId, IsAdmin);
    }

    // Tổng số tin chưa đọc, để hiện trên menu.
    [HttpGet("unread-count")]
    public async Task<ActionResult<int>> GetUnreadCount()
    {
        return await _chatService.CountUnreadAsync(CurrentUserId);
    }

    // Những nhân viên có thể chat riêng.
    [HttpGet("contacts")]
    public async Task<ActionResult<List<ChatContactDto>>> GetContacts()
    {
        return await _chatService.GetContactsAsync(CurrentUserId);
    }

    [HttpPost("direct")]
    public async Task<ActionResult<ConversationDto>> OpenDirect(OpenDirectChatRequest request)
    {
        var (result, conversation) =
            await _chatService.OpenDirectAsync(CurrentUserId, request.UserId!.Value, IsAdmin);
        return result == ChatResult.Success ? conversation! : ToProblem(result);
    }

    // Ví dụ /api/admin/chat/conversations/3/messages?beforeId=120
    [HttpGet("conversations/{id:int}/messages")]
    public async Task<ActionResult<MessageListDto>> GetMessages(int id, [FromQuery] MessageQuery query)
    {
        var messages = await _chatService.GetMessagesAsync(id, CurrentUserId, query);
        return messages == null ? ToProblem(ChatResult.NotFound) : messages;
    }

    [HttpPost("conversations/{id:int}/messages")]
    public async Task<ActionResult<MessageDto>> Send(int id, SendMessageRequest request)
    {
        var (result, message) = await _chatService.SendAsync(id, CurrentUserId, IsAdmin, request.Content);
        return result == ChatResult.Success ? message! : ToProblem(result);
    }

    [HttpPost("conversations/{id:int}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MarkRead(int id, MarkReadRequest request)
    {
        var result = await _chatService.MarkReadAsync(id, CurrentUserId, request.MessageId!.Value);
        return result == ChatResult.Success ? NoContent() : ToProblem(result);
    }

    private ObjectResult ToProblem(ChatResult result)
    {
        return result switch
        {
            ChatResult.NotFound => Problem(
                detail: "Không tìm thấy cuộc trò chuyện hoặc tin nhắn này.",
                statusCode: StatusCodes.Status404NotFound),
            ChatResult.InvalidUser => Problem(
                detail: "Chỉ chat riêng được với nhân viên khác không bị khóa. Hãy chọn người khác.",
                statusCode: StatusCodes.Status400BadRequest),
            ChatResult.AdminOnly => Problem(
                detail: "Chỉ quản trị viên gửi được tin vào kênh Thông báo.",
                statusCode: StatusCodes.Status403Forbidden),
            ChatResult.OtherUserInactive => Problem(
                detail: "Người này đang bị khóa hoặc không còn là nhân viên nên không nhận được tin.",
                statusCode: StatusCodes.Status409Conflict),
            _ => throw new ArgumentOutOfRangeException(nameof(result), result, "Chưa có câu báo cho kết quả này.")
        };
    }
}
