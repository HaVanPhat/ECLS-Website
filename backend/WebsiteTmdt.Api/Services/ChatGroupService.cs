using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Services;

// Tạo và quản lý nhóm chat. Gửi và đọc tin trong nhóm vẫn dùng ChatService, giống chat riêng.
// Chỉ người tạo nhóm được đổi tên, mời, xóa thành viên và xóa nhóm, kể cả quản trị viên cũng không làm thay.
public class ChatGroupService
{
    private readonly AppDbContext _db;
    private readonly ChatService _chatService;

    public ChatGroupService(AppDbContext db, ChatService chatService)
    {
        _db = db;
        _chatService = chatService;
    }

    public async Task<(ChatResult Result, ConversationDto? Conversation)> CreateAsync(
        CreateGroupRequest request, int userId, bool isAdmin)
    {
        // Bỏ người trùng và chính mình, vì người tạo luôn có trong nhóm.
        var otherIds = request.MemberIds.Where(id => id != userId).Distinct().ToList();
        if (otherIds.Count == 0 || !await _chatService.AreActiveStaffAsync(otherIds))
        {
            return (ChatResult.InvalidUser, null);
        }

        var group = new Conversation
        {
            Type = ConversationType.Group,
            Name = request.Name.Trim(),
            CreatedById = userId,
            Members = otherIds.Append(userId).Select(id => new ConversationMember { UserId = id }).ToList()
        };
        _db.Conversations.Add(group);
        await _db.SaveChangesAsync();

        await _chatService.NotifyMembersAsync(group.Id);
        return (ChatResult.Success, await _chatService.GetConversationAsync(group.Id, userId, isAdmin));
    }

    // Trả null khi không có nhóm này hoặc người gọi không phải thành viên.
    public async Task<List<GroupMemberDto>?> GetMembersAsync(int groupId, int userId)
    {
        var members = await _db.ConversationMembers
            .Where(m => m.ConversationId == groupId && m.Conversation.Type == ConversationType.Group)
            .OrderByDescending(m => m.UserId == m.Conversation.CreatedById)
            .ThenBy(m => m.User.FullName)
            .ThenBy(m => m.UserId)
            .Select(m => new GroupMemberDto
            {
                Id = m.UserId,
                FullName = m.User.FullName,
                AvatarUrl = m.User.AvatarUrl,
                IsCreator = m.UserId == m.Conversation.CreatedById
            })
            .ToListAsync();
        return members.Any(m => m.Id == userId) ? members : null;
    }

    public async Task<ChatResult> RenameAsync(int groupId, int userId, string name)
    {
        var access = await CheckCreatorAsync(groupId, userId);
        if (access != ChatResult.Success)
        {
            return access;
        }

        await _db.Conversations
            .Where(c => c.Id == groupId)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.Name, name.Trim()));
        await _chatService.NotifyMembersAsync(groupId);
        return ChatResult.Success;
    }

    public async Task<ChatResult> AddMembersAsync(int groupId, int userId, List<int> userIds)
    {
        var access = await CheckCreatorAsync(groupId, userId);
        if (access != ChatResult.Success)
        {
            return access;
        }

        var newIds = userIds.Distinct().ToList();
        if (!await _chatService.AreActiveStaffAsync(newIds))
        {
            return ChatResult.InvalidUser;
        }

        // Người đã ở trong nhóm thì bỏ qua, không báo lỗi.
        var currentIds = await _db.ConversationMembers
            .Where(m => m.ConversationId == groupId)
            .Select(m => m.UserId)
            .ToListAsync();
        // Người mới vẫn xem được tin cũ, nhưng tin cũ không tính là chưa đọc.
        var lastMessageId = await _db.Messages
            .Where(m => m.ConversationId == groupId)
            .MaxAsync(m => (int?)m.Id);
        _db.ConversationMembers.AddRange(newIds.Except(currentIds).Select(id => new ConversationMember
        {
            ConversationId = groupId,
            UserId = id,
            LastReadMessageId = lastMessageId
        }));

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Bấm hai lần liền nhau, hoặc nhóm vừa bị xóa ở tab khác.
            return ChatResult.GroupChanged;
        }

        await _chatService.NotifyMembersAsync(groupId);
        return ChatResult.Success;
    }

    public async Task<ChatResult> RemoveMemberAsync(int groupId, int userId, int memberId)
    {
        var access = await CheckCreatorAsync(groupId, userId);
        if (access != ChatResult.Success)
        {
            return access;
        }

        return memberId == userId
            ? ChatResult.CreatorCannotLeave
            : await DeleteMemberAsync(groupId, memberId);
    }

    public async Task<ChatResult> LeaveAsync(int groupId, int userId)
    {
        // Người tạo mà rời đi thì nhóm không còn ai quản lý.
        return await CheckCreatorAsync(groupId, userId) switch
        {
            ChatResult.NotFound => ChatResult.NotFound,
            ChatResult.Success => ChatResult.CreatorCannotLeave,
            _ => await DeleteMemberAsync(groupId, userId)
        };
    }

    // Database tự xóa thành viên và tin nhắn của nhóm theo (Cascade).
    public async Task<ChatResult> DeleteAsync(int groupId, int userId)
    {
        var access = await CheckCreatorAsync(groupId, userId);
        if (access != ChatResult.Success)
        {
            return access;
        }

        // Phải lấy danh sách trước, vì xóa xong thì không còn biết cần báo cho ai.
        var memberIds = await _db.ConversationMembers
            .Where(m => m.ConversationId == groupId)
            .Select(m => m.UserId)
            .ToListAsync();
        await _db.Conversations.Where(c => c.Id == groupId).ExecuteDeleteAsync();
        await _chatService.NotifyAsync(groupId, memberIds);
        return ChatResult.Success;
    }

    private async Task<ChatResult> DeleteMemberAsync(int groupId, int memberId)
    {
        // Chỉ xóa tên khỏi nhóm. Tin nhắn người đó đã gửi vẫn còn.
        var deleted = await _db.ConversationMembers
            .Where(m => m.ConversationId == groupId && m.UserId == memberId)
            .ExecuteDeleteAsync();
        if (deleted == 0)
        {
            return ChatResult.NotFound;
        }

        await _chatService.NotifyMembersAsync(groupId);
        // Người vừa ra khỏi nhóm cũng cần được báo, để nhóm biến mất khỏi danh sách của họ.
        await _chatService.NotifyAsync(groupId, [memberId]);
        return ChatResult.Success;
    }

    // Success: là người tạo. NotCreator: là thành viên thường. NotFound: không phải thành viên,
    // hoặc đây là chat riêng hay kênh Thông báo.
    private async Task<ChatResult> CheckCreatorAsync(int groupId, int userId)
    {
        var membership = await _db.ConversationMembers
            .Where(m => m.ConversationId == groupId && m.UserId == userId
                && m.Conversation.Type == ConversationType.Group)
            .Select(m => new { m.Conversation.CreatedById })
            .SingleOrDefaultAsync();
        if (membership == null)
        {
            return ChatResult.NotFound;
        }

        return membership.CreatedById == userId ? ChatResult.Success : ChatResult.NotCreator;
    }
}
