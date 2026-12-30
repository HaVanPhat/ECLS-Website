using System.Linq.Expressions;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Hubs;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Services;

// Chat nội bộ của nhân viên. Mọi hàm đều nhận userId và chỉ làm việc với cuộc trò chuyện
// mà người đó là thành viên, nên biết Id của cuộc trò chuyện khác cũng không đọc được.
public class ChatService
{
    private readonly AppDbContext _db;
    private readonly IHubContext<ChatHub> _hub;

    public ChatService(AppDbContext db, IHubContext<ChatHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    // Viết một lần để danh sách chat và danh sách tin nhắn trả về cùng một dạng.
    private static readonly Expression<Func<Message, MessageDto>> ToMessageDto = m => new MessageDto
    {
        Id = m.Id,
        SenderId = m.SenderId,
        SenderName = m.Sender.FullName,
        SenderAvatarUrl = m.Sender.AvatarUrl,
        Content = m.Content,
        SentAt = m.SentAt
    };

    public async Task<List<ConversationDto>> GetConversationsAsync(int userId, bool isAdmin)
    {
        // Chat riêng chưa có tin nào thì chưa hiện, để mở nhầm một người không làm phiền họ.
        var conversations = await SelectConversations(
                MyMemberships(userId).Where(m =>
                    m.Conversation.Type != ConversationType.Direct || m.Conversation.Messages.Any()),
                userId, isAdmin)
            .ToListAsync();

        // Kênh Thông báo luôn ở đầu, còn lại thì có tin mới nhất ở trên.
        return conversations
            .OrderByDescending(c => c.Type == ConversationType.Announcement)
            .ThenByDescending(c => c.LastMessage?.Id ?? 0)
            .ToList();
    }

    // Trả null khi không phải thành viên.
    public Task<ConversationDto?> GetConversationAsync(int conversationId, int userId, bool isAdmin)
    {
        return SelectConversations(
                MyMemberships(userId).Where(m => m.ConversationId == conversationId), userId, isAdmin)
            .SingleOrDefaultAsync();
    }

    // Tất cả đều là nhân viên không bị khóa. Danh sách truyền vào không được có số trùng.
    public async Task<bool> AreActiveStaffAsync(List<int> userIds)
    {
        return await ActiveStaff().CountAsync(u => userIds.Contains(u.Id)) == userIds.Count;
    }

    // Tổng số tin chưa đọc, để hiện trên menu.
    public async Task<int> CountUnreadAsync(int userId)
    {
        return await MyMemberships(userId)
            .SelectMany(m => m.Conversation.Messages
                .Where(message => message.SenderId != userId && message.Id > (m.LastReadMessageId ?? 0)))
            .CountAsync();
    }

    public async Task<List<ChatContactDto>> GetContactsAsync(int userId)
    {
        return await ActiveStaff()
            .Where(u => u.Id != userId)
            .OrderBy(u => u.FullName)
            .ThenBy(u => u.Id)
            .Select(u => new ChatContactDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email!,
                AvatarUrl = u.AvatarUrl
            })
            .ToListAsync();
    }

    // Mở chat riêng: có rồi thì trả về cái cũ, chưa có thì tạo mới.
    public async Task<(ChatResult Result, ConversationDto? Conversation)> OpenDirectAsync(
        int userId, int otherUserId, bool isAdmin)
    {
        if (otherUserId == userId || !await ActiveStaff().AnyAsync(u => u.Id == otherUserId))
        {
            return (ChatResult.InvalidUser, null);
        }

        // Số nhỏ đứng trước, nên ai mở trước cũng ra cùng một khóa.
        var directKey = $"{Math.Min(userId, otherUserId)}_{Math.Max(userId, otherUserId)}";
        var id = await FindDirectIdAsync(directKey);
        if (id == null)
        {
            var conversation = new Conversation
            {
                Type = ConversationType.Direct,
                CreatedById = userId,
                DirectKey = directKey,
                Members =
                [
                    new ConversationMember { UserId = userId },
                    new ConversationMember { UserId = otherUserId }
                ]
            };
            _db.Conversations.Add(conversation);
            try
            {
                await _db.SaveChangesAsync();
                id = conversation.Id;
            }
            catch (DbUpdateException)
            {
                // Hai người cùng bấm một lúc: người kia vừa tạo xong và DirectKey không cho trùng.
                // Dùng luôn cái họ tạo. Không tìm thấy thì là lỗi khác, để lỗi đi tiếp.
                _db.ChangeTracker.Clear();
                id = await FindDirectIdAsync(directKey);
                if (id == null)
                {
                    throw;
                }
            }
        }

        return (ChatResult.Success, await GetConversationAsync(id.Value, userId, isAdmin));
    }

    // Trả null khi không phải thành viên.
    public async Task<MessageListDto?> GetMessagesAsync(int conversationId, int userId, MessageQuery query)
    {
        if (!await IsMemberAsync(conversationId, userId))
        {
            return null;
        }

        var messages = _db.Messages.Where(m => m.ConversationId == conversationId);
        if (query.BeforeId != null)
        {
            messages = messages.Where(m => m.Id < query.BeforeId);
        }

        // Lấy dư một tin để biết còn tin cũ hơn không, đỡ phải đếm cả bảng.
        var items = await messages
            .OrderByDescending(m => m.Id)
            .Take(query.PageSize + 1)
            .Select(ToMessageDto)
            .ToListAsync();
        var hasOlder = items.Count > query.PageSize;
        if (hasOlder)
        {
            items.RemoveAt(items.Count - 1);
        }

        items.Reverse();
        return new MessageListDto { Items = items, HasOlder = hasOlder };
    }

    public async Task<(ChatResult Result, MessageDto? Message)> SendAsync(
        int conversationId, int userId, bool isAdmin, string content)
    {
        var conversation = await GetConversationAsync(conversationId, userId, isAdmin);
        if (conversation == null)
        {
            return (ChatResult.NotFound, null);
        }

        if (!conversation.CanSend)
        {
            return (conversation.Type == ConversationType.Announcement
                ? ChatResult.AdminOnly
                : ChatResult.OtherUserInactive, null);
        }

        var message = new Message
        {
            ConversationId = conversationId,
            SenderId = userId,
            Content = content.Trim()
        };
        _db.Messages.Add(message);
        await _db.SaveChangesAsync();

        // Báo cho cả người gửi, để tab hoặc máy khác của họ cũng cập nhật.
        await NotifyMembersAsync(conversationId);

        var dto = await _db.Messages.Where(m => m.Id == message.Id).Select(ToMessageDto).SingleAsync();
        return (ChatResult.Success, dto);
    }

    public async Task<ChatResult> MarkReadAsync(int conversationId, int userId, int messageId)
    {
        if (!await IsMemberAsync(conversationId, userId))
        {
            return ChatResult.NotFound;
        }

        // Tin phải thuộc cuộc trò chuyện này. Nếu nhận số bất kỳ thì một số quá lớn
        // sẽ làm mọi tin sau này bị coi là đã đọc.
        if (!await _db.Messages.AnyAsync(m => m.Id == messageId && m.ConversationId == conversationId))
        {
            return ChatResult.NotFound;
        }

        // Chỉ tăng, không giảm: hai tab báo lệch thứ tự thì tin đã đọc không quay lại thành chưa đọc.
        var changed = await _db.ConversationMembers
            .Where(m => m.ConversationId == conversationId && m.UserId == userId
                && (m.LastReadMessageId == null || m.LastReadMessageId < messageId))
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.LastReadMessageId, messageId));
        if (changed > 0)
        {
            await NotifyAsync(conversationId, [userId]);
        }

        return ChatResult.Success;
    }

    private IQueryable<ConversationMember> MyMemberships(int userId)
    {
        return _db.ConversationMembers.Where(m => m.UserId == userId);
    }

    private Task<bool> IsMemberAsync(int conversationId, int userId)
    {
        return MyMemberships(userId).AnyAsync(m => m.ConversationId == conversationId);
    }

    private Task<int?> FindDirectIdAsync(string directKey)
    {
        return _db.Conversations
            .Where(c => c.DirectKey == directKey)
            .Select(c => (int?)c.Id)
            .SingleOrDefaultAsync();
    }

    private IQueryable<ConversationDto> SelectConversations(
        IQueryable<ConversationMember> memberships, int userId, bool isAdmin)
    {
        var activeStaffIds = ActiveStaff().Select(u => u.Id);

        return memberships
            .Select(m => new
            {
                m.Conversation,
                m.LastReadMessageId,
                // Chỉ chat riêng mới có "người kia".
                Other = m.Conversation.Members
                    .Where(o => m.Conversation.Type == ConversationType.Direct && o.UserId != userId)
                    .Select(o => o.User)
                    .FirstOrDefault()
            })
            .Select(x => new ConversationDto
            {
                Id = x.Conversation.Id,
                Type = x.Conversation.Type,
                Name = x.Other != null ? x.Other.FullName : x.Conversation.Name ?? "",
                OtherUserId = x.Other != null ? x.Other.Id : null,
                AvatarUrl = x.Other != null ? x.Other.AvatarUrl : null,
                LastMessage = x.Conversation.Messages
                    .AsQueryable()
                    .OrderByDescending(message => message.Id)
                    .Select(ToMessageDto)
                    .FirstOrDefault(),
                UnreadCount = x.Conversation.Messages.Count(message =>
                    message.SenderId != userId && message.Id > (x.LastReadMessageId ?? 0)),
                CanSend = x.Conversation.Type == ConversationType.Announcement ? isAdmin
                    : x.Conversation.Type == ConversationType.Direct
                        ? x.Other != null && activeStaffIds.Contains(x.Other.Id)
                    : true,
                IsGroupCreator = x.Conversation.Type == ConversationType.Group && x.Conversation.CreatedById == userId
            });
    }

    // Nhân viên và quản trị viên không bị khóa. Quản trị viên cũng có vai trò Staff.
    private IQueryable<AppUser> ActiveStaff()
    {
        var staffIds = from userRole in _db.UserRoles
            join role in _db.Roles on userRole.RoleId equals role.Id
            where role.Name == AppRoles.Staff
            select userRole.UserId;

        return _db.Users.Where(u => staffIds.Contains(u.Id) && u.LockoutEnd != AppUser.LockedForever);
    }

    public async Task NotifyMembersAsync(int conversationId)
    {
        var memberIds = await _db.ConversationMembers
            .Where(m => m.ConversationId == conversationId)
            .Select(m => m.UserId)
            .ToListAsync();
        await NotifyAsync(conversationId, memberIds);
    }

    // Chỉ gửi Id cuộc trò chuyện, không gửi nội dung tin. Trình duyệt nhận được thì gọi lại API,
    // và API luôn kiểm tra vé, vai trò, thành viên. Nhờ vậy người vừa bị khóa mà còn giữ kết nối
    // cũng không đọc được tin mới.
    public Task NotifyAsync(int conversationId, IEnumerable<int> userIds)
    {
        return _hub.Clients
            .Users(userIds.Select(id => id.ToString()))
            .SendAsync(ChatHub.ConversationChanged, conversationId);
    }
}
