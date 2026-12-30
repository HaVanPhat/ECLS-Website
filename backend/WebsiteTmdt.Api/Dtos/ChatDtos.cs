using System.ComponentModel.DataAnnotations;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Dtos;

// Một dòng trong danh sách chat.
public class ConversationDto
{
    public required int Id { get; set; }
    public required ConversationType Type { get; set; }

    // Tên người kia với chat riêng, tên nhóm hoặc "Thông báo" với hai loại còn lại.
    public required string Name { get; set; }

    // Hai cột này chỉ có ở chat riêng.
    public required int? OtherUserId { get; set; }
    public required string? AvatarUrl { get; set; }

    // null là chưa có tin nào.
    public required MessageDto? LastMessage { get; set; }
    public required int UnreadCount { get; set; }

    // false thì giao diện ẩn ô nhập tin. Backend vẫn tự kiểm tra lại khi gửi.
    public required bool CanSend { get; set; }

    // true thì giao diện hiện các nút quản lý nhóm. Chat riêng và kênh Thông báo luôn là false.
    public required bool IsGroupCreator { get; set; }
}

public class MessageDto
{
    public required int Id { get; set; }
    public required int SenderId { get; set; }
    public required string SenderName { get; set; }
    public required string? SenderAvatarUrl { get; set; }
    public required string Content { get; set; }
    public required DateTime SentAt { get; set; }
}

// Một đoạn tin nhắn, tin cũ ở trên. Không dùng PagedResult vì tin mới đến liên tục
// sẽ làm số trang bị lệch. Muốn xem tiếp thì hỏi các tin cũ hơn tin đầu tiên đang có.
public class MessageListDto
{
    public required List<MessageDto> Items { get; set; }
    public required bool HasOlder { get; set; }
}

public class MessageQuery
{
    // Bỏ trống thì lấy các tin mới nhất.
    public int? BeforeId { get; set; }

    [Range(1, 100, ErrorMessage = "Mỗi lần chỉ tải được từ 1 đến 100 tin.")]
    public int PageSize { get; set; } = 30;
}

// Người có thể chat riêng, dùng cho danh sách chọn người.
public class ChatContactDto
{
    public required int Id { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public required string? AvatarUrl { get; set; }
}

public class OpenDirectChatRequest
{
    [Required(ErrorMessage = "Vui lòng chọn người muốn chat.")]
    public int? UserId { get; set; }
}

public class CreateGroupRequest
{
    [Required(ErrorMessage = "Vui lòng nhập tên nhóm.")]
    [MaxLength(100, ErrorMessage = "Tên nhóm tối đa 100 ký tự.")]
    public string Name { get; set; } = "";

    // Không cần ghi người tạo, hệ thống tự thêm.
    [Required(ErrorMessage = "Vui lòng chọn thành viên.")]
    [MinLength(1, ErrorMessage = "Vui lòng chọn ít nhất một thành viên.")]
    [MaxLength(200, ErrorMessage = "Mỗi lần chỉ thêm được tối đa 200 người.")]
    public List<int> MemberIds { get; set; } = [];
}

public class RenameGroupRequest
{
    [Required(ErrorMessage = "Vui lòng nhập tên nhóm.")]
    [MaxLength(100, ErrorMessage = "Tên nhóm tối đa 100 ký tự.")]
    public string Name { get; set; } = "";
}

public class AddGroupMembersRequest
{
    [Required(ErrorMessage = "Vui lòng chọn thành viên.")]
    [MinLength(1, ErrorMessage = "Vui lòng chọn ít nhất một thành viên.")]
    [MaxLength(200, ErrorMessage = "Mỗi lần chỉ thêm được tối đa 200 người.")]
    public List<int> UserIds { get; set; } = [];
}

public class GroupMemberDto
{
    public required int Id { get; set; }
    public required string FullName { get; set; }
    public required string? AvatarUrl { get; set; }
    public required bool IsCreator { get; set; }
}

public class SendMessageRequest
{
    // Required cũng từ chối tin chỉ có dấu cách.
    [Required(ErrorMessage = "Vui lòng nhập nội dung tin nhắn.")]
    [MaxLength(2000, ErrorMessage = "Tin nhắn tối đa 2000 ký tự.")]
    public string Content { get; set; } = "";
}

public class MarkReadRequest
{
    // Tin mới nhất đang hiện trên màn hình.
    [Required(ErrorMessage = "Thiếu mã tin nhắn đã đọc.")]
    public int? MessageId { get; set; }
}
