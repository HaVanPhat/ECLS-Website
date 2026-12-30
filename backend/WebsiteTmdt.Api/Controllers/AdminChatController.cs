using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Chat nội bộ: xem, mở chat riêng, gửi và đọc tin của cả ba loại chat. Khách không gọi được.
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
        return result == ChatResult.Success ? conversation! : this.ToChatProblem(result);
    }

    // Ví dụ /api/admin/chat/conversations/3/messages?beforeId=120
    [HttpGet("conversations/{id:int}/messages")]
    public async Task<ActionResult<MessageListDto>> GetMessages(int id, [FromQuery] MessageQuery query)
    {
        var messages = await _chatService.GetMessagesAsync(id, CurrentUserId, query);
        return messages == null ? this.ToChatProblem(ChatResult.NotFound) : messages;
    }

    [HttpPost("conversations/{id:int}/messages")]
    public async Task<ActionResult<MessageDto>> Send(int id, SendMessageRequest request)
    {
        var (result, message) = await _chatService.SendAsync(id, CurrentUserId, IsAdmin, request.Content);
        return result == ChatResult.Success ? message! : this.ToChatProblem(result);
    }

    [HttpPost("conversations/{id:int}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MarkRead(int id, MarkReadRequest request)
    {
        var result = await _chatService.MarkReadAsync(id, CurrentUserId, request.MessageId!.Value);
        return result == ChatResult.Success ? NoContent() : this.ToChatProblem(result);
    }
}
