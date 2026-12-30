using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Tạo và quản lý nhóm chat. Nhân viên nào cũng tạo được nhóm.
// Gửi và đọc tin trong nhóm dùng chung API ở AdminChatController.
[Authorize(Roles = AppRoles.Staff)]
[ApiController]
[Route("api/admin/chat/groups")]
public class AdminChatGroupsController : ControllerBase
{
    private readonly ChatGroupService _groupService;

    public AdminChatGroupsController(ChatGroupService groupService)
    {
        _groupService = groupService;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue("sub")!);

    [HttpPost]
    public async Task<ActionResult<ConversationDto>> Create(CreateGroupRequest request)
    {
        var (result, conversation) =
            await _groupService.CreateAsync(request, CurrentUserId, User.IsInRole(AppRoles.Admin));
        return result == ChatResult.Success ? conversation! : this.ToChatProblem(result);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Rename(int id, RenameGroupRequest request)
    {
        return ToResponse(await _groupService.RenameAsync(id, CurrentUserId, request.Name));
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id)
    {
        return ToResponse(await _groupService.DeleteAsync(id, CurrentUserId));
    }

    [HttpGet("{id:int}/members")]
    public async Task<ActionResult<List<GroupMemberDto>>> GetMembers(int id)
    {
        var members = await _groupService.GetMembersAsync(id, CurrentUserId);
        return members == null ? this.ToChatProblem(ChatResult.NotFound) : members;
    }

    [HttpPost("{id:int}/members")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> AddMembers(int id, AddGroupMembersRequest request)
    {
        return ToResponse(await _groupService.AddMembersAsync(id, CurrentUserId, request.UserIds));
    }

    [HttpDelete("{id:int}/members/{userId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveMember(int id, int userId)
    {
        return ToResponse(await _groupService.RemoveMemberAsync(id, CurrentUserId, userId));
    }

    [HttpPost("{id:int}/leave")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Leave(int id)
    {
        return ToResponse(await _groupService.LeaveAsync(id, CurrentUserId));
    }

    private IActionResult ToResponse(ChatResult result)
    {
        return result == ChatResult.Success ? NoContent() : this.ToChatProblem(result);
    }
}
