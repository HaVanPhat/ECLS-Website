using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Tests;

// Test chat nội bộ qua API thật: ai đọc được tin nào, ai gửi được, đếm tin chưa đọc và báo tin mới.
[Collection(nameof(DatabaseCollection))]
public class ChatTests : IClassFixture<ApiFactory>
{
    private const string ChatUrl = "/api/admin/chat";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly TestDatabase _database;
    private readonly ApiFactory _factory;

    public ChatTests(TestDatabase database, ApiFactory factory)
    {
        _database = database;
        _factory = factory;
    }

    [Fact]
    public async Task OpenDirect_FromEitherSide_GivesTheSameConversation()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());

        var first = await OpenDirectAsync(a, b);
        var second = await OpenDirectAsync(b, a);

        Assert.Equal(first.Id, second.Id);
        Assert.Equal(GetUserId(b), first.OtherUserId);
        Assert.Equal(GetUserId(a), second.OtherUserId);
    }

    [Fact]
    public async Task OpenDirect_AtTheSameTime_CreatesOnlyOneConversation()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());

        var opened = await Task.WhenAll(
            Enumerable.Range(0, 10).Select(i => i % 2 == 0 ? OpenDirectAsync(a, b) : OpenDirectAsync(b, a)));

        Assert.Single(opened.Select(c => c.Id).Distinct());
    }

    [Fact]
    public async Task OpenDirect_WithSelfCustomerOrLockedStaff_Returns400()
    {
        var staff = await CreateStaffAsync();
        var customer = await _factory.CreateClientWithRolesAsync(AppRoles.Customer);
        var locked = await CreateStaffAsync();
        await LockAsync(GetUserId(locked));

        foreach (var userId in new[] { GetUserId(staff), GetUserId(customer), GetUserId(locked), int.MaxValue })
        {
            var response = await staff.PostAsJsonAsync($"{ChatUrl}/direct", new { userId });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var contactIds = (await GetAsync<List<ChatContactDto>>(staff, "contacts")).Select(c => c.Id).ToList();
        Assert.DoesNotContain(GetUserId(staff), contactIds);
        Assert.DoesNotContain(GetUserId(customer), contactIds);
        Assert.DoesNotContain(GetUserId(locked), contactIds);
    }

    [Fact]
    public async Task EmptyDirectChat_IsHiddenUntilTheFirstMessage()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        Assert.DoesNotContain(await GetConversationsAsync(b), c => c.Id == id);

        await SendOkAsync(a, id, "  Chào bạn ");

        var row = Assert.Single(await GetConversationsAsync(b), c => c.Id == id);
        Assert.Equal("Chào bạn", row.LastMessage!.Content);
        Assert.Equal(GetUserId(a), row.LastMessage.SenderId);
        Assert.True(row.CanSend);
    }

    [Fact]
    public async Task UnreadCount_CountsOnlyMessagesFromOthers_AndGoesDownAfterReading()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        var first = await SendOkAsync(a, id, "Một");
        var second = await SendOkAsync(a, id, "Hai");

        Assert.Equal(0, await GetAsync<int>(a, "unread-count"));
        Assert.Equal(2, await GetAsync<int>(b, "unread-count"));
        Assert.Equal(2, (await GetConversationsAsync(b)).Single(c => c.Id == id).UnreadCount);

        Assert.Equal(HttpStatusCode.NoContent, await MarkReadAsync(b, id, first.Id));
        Assert.Equal(1, await GetAsync<int>(b, "unread-count"));
        Assert.Equal(HttpStatusCode.NoContent, await MarkReadAsync(b, id, second.Id));
        Assert.Equal(0, await GetAsync<int>(b, "unread-count"));

        // Báo muộn một tin cũ hơn thì không làm số tin chưa đọc tăng lại.
        Assert.Equal(HttpStatusCode.NoContent, await MarkReadAsync(b, id, first.Id));
        Assert.Equal(0, await GetAsync<int>(b, "unread-count"));
    }

    [Fact]
    public async Task MarkRead_WithMessageOfAnotherConversation_Returns404()
    {
        var (a, b, c) = (await CreateStaffAsync(), await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        await SendOkAsync(a, id, "Tin");
        var other = await SendOkAsync(a, (await OpenDirectAsync(a, c)).Id, "Tin khác");

        Assert.Equal(HttpStatusCode.NotFound, await MarkReadAsync(b, id, other.Id));
        Assert.Equal(HttpStatusCode.NotFound, await MarkReadAsync(b, id, int.MaxValue));
        Assert.Equal(1, await GetAsync<int>(b, "unread-count"));
    }

    [Fact]
    public async Task Messages_AreLoadedFromNewestToOldest()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        for (var i = 1; i <= 5; i++)
        {
            await SendOkAsync(a, id, $"Tin {i}");
        }

        var newest = await GetAsync<MessageListDto>(b, $"conversations/{id}/messages?pageSize=2");
        Assert.Equal(["Tin 4", "Tin 5"], newest.Items.Select(m => m.Content));
        Assert.True(newest.HasOlder);

        var older = await GetAsync<MessageListDto>(
            b, $"conversations/{id}/messages?pageSize=3&beforeId={newest.Items[0].Id}");
        Assert.Equal(["Tin 1", "Tin 2", "Tin 3"], older.Items.Select(m => m.Content));
        Assert.False(older.HasOlder);
    }

    // Quan trọng nhất: biết Id cũng không đọc được, kể cả quản trị viên.
    [Fact]
    public async Task NonMember_CannotReadSendOrMark()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        var message = await SendOkAsync(a, id, "Riêng tư");

        foreach (var outsider in new[] { await CreateStaffAsync(), await CreateAdminAsync() })
        {
            var read = await outsider.GetAsync($"{ChatUrl}/conversations/{id}/messages");
            Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(outsider, id, "Xen vào")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, await MarkReadAsync(outsider, id, message.Id));
            Assert.DoesNotContain(await GetConversationsAsync(outsider), c => c.Id == id);
        }
    }

    [Fact]
    public async Task Announcement_IsFirst_AndOnlyAdminCanSend()
    {
        var admin = await CreateAdminAsync();
        var staff = await CreateStaffAsync();
        await SendOkAsync(admin, (await OpenDirectAsync(admin, staff)).Id, "Chat riêng");

        var channel = (await GetConversationsAsync(staff))[0];
        Assert.Equal(ConversationType.Announcement, channel.Type);
        Assert.False(channel.CanSend);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(staff, channel.Id, "Thử")).StatusCode);

        Assert.True((await GetConversationsAsync(admin))[0].CanSend);
        await SendOkAsync(admin, channel.Id, "Họp lúc 9 giờ");
        var updated = (await GetConversationsAsync(staff))[0];
        Assert.Equal("Họp lúc 9 giờ", updated.LastMessage!.Content);
        Assert.Equal(1, updated.UnreadCount);
    }

    [Fact]
    public async Task Send_ToLockedStaff_Returns409_ButOldMessagesStay()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        await SendOkAsync(a, id, "Tin cũ");
        await LockAsync(GetUserId(b));

        Assert.Equal(HttpStatusCode.Conflict, (await SendAsync(a, id, "Còn đó không?")).StatusCode);
        Assert.False((await GetConversationsAsync(a)).Single(c => c.Id == id).CanSend);
        Assert.Single((await GetAsync<MessageListDto>(a, $"conversations/{id}/messages")).Items);
    }

    [Fact]
    public async Task Send_EmptyOrTooLong_Returns400()
    {
        var (a, b) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;

        Assert.Equal(HttpStatusCode.BadRequest, (await SendAsync(a, id, "   ")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await SendAsync(a, id, new string('a', 2001))).StatusCode);
        await SendOkAsync(a, id, new string('a', 2000));
    }

    [Fact]
    public async Task Hub_NotifiesMembersOnly()
    {
        var (a, b, outsider) = (await CreateStaffAsync(), await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await OpenDirectAsync(a, b)).Id;
        using var socketB = await ConnectHubAsync(GetToken(b));
        using var socketOutsider = await ConnectHubAsync(GetToken(outsider));

        await SendOkAsync(a, id, "Nội dung bí mật");

        var received = await WaitForEventAsync(socketB);
        Assert.Contains($"\"ConversationChanged\",\"arguments\":[{id}]", received);
        // Chỉ báo Id, nội dung thì phải gọi API để lấy.
        Assert.DoesNotContain("bí mật", received);

        // Người ngoài chỉ nhận được sự kiện của chính họ, là sự kiện gửi sau cùng.
        var ownId = (await OpenDirectAsync(outsider, a)).Id;
        await SendOkAsync(a, ownId, "Chào");
        Assert.Contains($"[{ownId}]", await WaitForEventAsync(socketOutsider));
    }

    [Fact]
    public async Task Hub_RejectsMissingTokenAndCustomer()
    {
        var customer = await _factory.CreateClientWithRolesAsync(AppRoles.Customer);
        var staff = await CreateStaffAsync();
        var anonymous = _factory.CreateClient();
        const string url = "/hubs/chat/negotiate?negotiateVersion=1";

        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsync(url, null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await anonymous.PostAsync($"{url}&access_token={GetToken(customer)}", null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK,
            (await anonymous.PostAsync($"{url}&access_token={GetToken(staff)}", null)).StatusCode);

        // Vé trên địa chỉ chỉ dùng được cho chat, không dùng được cho API khác.
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await anonymous.GetAsync($"{ChatUrl}/conversations?access_token={GetToken(staff)}")).StatusCode);
    }

    [Fact]
    public async Task Group_IsSeenByAllMembers_AndMessagesReachThem()
    {
        var (creator, a, b) = (await CreateStaffAsync(), await CreateStaffAsync(), await CreateStaffAsync());
        // Có số trùng và cả chính người tạo, nhóm vẫn chỉ có 3 người.
        var group = await CreateGroupAsync(creator, "  Kho hàng ", GetUserId(a), GetUserId(a), GetUserId(b), GetUserId(creator));
        Assert.Equal("Kho hàng", group.Name);
        Assert.True(group.IsGroupCreator);

        var members = await GetAsync<List<GroupMemberDto>>(a, $"groups/{group.Id}/members");
        Assert.Equal(3, members.Count);
        Assert.Equal(GetUserId(creator), members[0].Id);
        Assert.Equal([true, false, false], members.Select(m => m.IsCreator));

        await SendOkAsync(a, group.Id, "Chào nhóm");
        var row = (await GetConversationsAsync(b)).Single(c => c.Id == group.Id);
        Assert.Equal(1, row.UnreadCount);
        Assert.False(row.IsGroupCreator);
        Assert.Null(row.OtherUserId);
    }

    [Fact]
    public async Task CreateGroup_WithoutOthersOrWithCustomer_Returns400()
    {
        var staff = await CreateStaffAsync();
        var customer = await _factory.CreateClientWithRolesAsync(AppRoles.Customer);

        foreach (var ids in new int[][] { [], [GetUserId(staff)], [GetUserId(customer)] })
        {
            var response = await staff.PostAsJsonAsync($"{ChatUrl}/groups", new { name = "Nhóm", memberIds = ids });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        var noName = await staff.PostAsJsonAsync(
            $"{ChatUrl}/groups", new { name = " ", memberIds = new[] { GetUserId(await CreateStaffAsync()) } });
        Assert.Equal(HttpStatusCode.BadRequest, noName.StatusCode);
    }

    [Fact]
    public async Task OnlyCreator_CanManageGroup()
    {
        var (creator, member) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await CreateGroupAsync(creator, "Nhóm", GetUserId(member))).Id;
        var newcomer = GetUserId(await CreateStaffAsync());

        // Thành viên thường thì 403. Người ngoài, kể cả quản trị viên, thì 404 như thể nhóm không tồn tại.
        foreach (var (client, expected) in new[]
                 {
                     (member, HttpStatusCode.Forbidden), (await CreateAdminAsync(), HttpStatusCode.NotFound)
                 })
        {
            Assert.Equal(expected, await RenameAsync(client, id, "Đổi"));
            Assert.Equal(expected, await AddMembersAsync(client, id, newcomer));
            Assert.Equal(expected, await DeleteAsync(client, $"groups/{id}/members/{GetUserId(creator)}"));
            Assert.Equal(expected, await DeleteAsync(client, $"groups/{id}"));
        }

        Assert.Equal(HttpStatusCode.NoContent, await RenameAsync(creator, id, "Tên mới"));
        Assert.Equal("Tên mới", (await GetConversationsAsync(member)).Single(c => c.Id == id).Name);
    }

    [Fact]
    public async Task AddedMember_SeesOldMessages_ButTheyAreNotUnread()
    {
        var (creator, a, late) = (await CreateStaffAsync(), await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await CreateGroupAsync(creator, "Nhóm", GetUserId(a))).Id;
        await SendOkAsync(creator, id, "Tin cũ");

        // Người đã ở trong nhóm thì bỏ qua.
        Assert.Equal(HttpStatusCode.NoContent, await AddMembersAsync(creator, id, GetUserId(a), GetUserId(late)));
        Assert.Single((await GetAsync<MessageListDto>(late, $"conversations/{id}/messages")).Items);
        Assert.Equal(0, await GetAsync<int>(late, "unread-count"));
        Assert.Equal(1, await GetAsync<int>(a, "unread-count"));

        await SendOkAsync(a, id, "Tin mới");
        Assert.Equal(1, await GetAsync<int>(late, "unread-count"));
    }

    [Fact]
    public async Task LeavingOrRemovedMember_LosesAccess_ButTheirMessagesStay()
    {
        var (creator, a, b) = (await CreateStaffAsync(), await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await CreateGroupAsync(creator, "Nhóm", GetUserId(a), GetUserId(b))).Id;
        await SendOkAsync(a, id, "Tin của A");
        using var socketB = await ConnectHubAsync(GetToken(b));

        Assert.Equal(HttpStatusCode.NoContent, await LeaveAsync(a, id));
        Assert.Contains($"[{id}]", await WaitForEventAsync(socketB));
        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(creator, $"groups/{id}/members/{GetUserId(b)}"));
        // Người bị xóa cũng được báo, để nhóm biến mất khỏi màn hình của họ.
        Assert.Contains($"[{id}]", await WaitForEventAsync(socketB));

        foreach (var former in new[] { a, b })
        {
            var read = await former.GetAsync($"{ChatUrl}/conversations/{id}/messages");
            Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(former, id, "Còn đây")).StatusCode);
            Assert.Equal(0, await GetAsync<int>(former, "unread-count"));
        }

        Assert.Single((await GetAsync<MessageListDto>(creator, $"conversations/{id}/messages")).Items);
    }

    [Fact]
    public async Task Creator_CannotLeave_ButCanDeleteTheGroup()
    {
        var (creator, a) = (await CreateStaffAsync(), await CreateStaffAsync());
        var id = (await CreateGroupAsync(creator, "Nhóm", GetUserId(a))).Id;
        await SendOkAsync(a, id, "Tin");

        Assert.Equal(HttpStatusCode.Conflict, await LeaveAsync(creator, id));
        Assert.Equal(HttpStatusCode.Conflict, await DeleteAsync(creator, $"groups/{id}/members/{GetUserId(creator)}"));
        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(creator, $"groups/{id}"));

        Assert.DoesNotContain(await GetConversationsAsync(a), c => c.Id == id);
        await using var db = _database.CreateContext();
        Assert.False(await db.Messages.AnyAsync(m => m.ConversationId == id));
        Assert.False(await db.ConversationMembers.AnyAsync(m => m.ConversationId == id));
    }

    // Nếu lọt qua được thì có người xóa mất kênh Thông báo, hoặc kéo người thứ ba vào chat riêng.
    [Fact]
    public async Task GroupActions_DoNotWorkOnDirectChatOrAnnouncement()
    {
        var admin = await CreateAdminAsync();
        var staff = await CreateStaffAsync();
        var directId = (await OpenDirectAsync(admin, staff)).Id;
        var channelId = (await GetConversationsAsync(admin))[0].Id;

        foreach (var id in new[] { directId, channelId })
        {
            Assert.Equal(HttpStatusCode.NotFound, await RenameAsync(admin, id, "Đổi"));
            Assert.Equal(HttpStatusCode.NotFound, await AddMembersAsync(admin, id, GetUserId(await CreateStaffAsync())));
            Assert.Equal(HttpStatusCode.NotFound, await DeleteAsync(admin, $"groups/{id}/members/{GetUserId(staff)}"));
            Assert.Equal(HttpStatusCode.NotFound, await LeaveAsync(staff, id));
            Assert.Equal(HttpStatusCode.NotFound, await DeleteAsync(admin, $"groups/{id}"));
        }
    }

    private static async Task<ConversationDto> CreateGroupAsync(HttpClient client, string name, params int[] memberIds)
    {
        var response = await client.PostAsJsonAsync($"{ChatUrl}/groups", new { name, memberIds });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ConversationDto>(JsonOptions))!;
    }

    private static async Task<HttpStatusCode> RenameAsync(HttpClient client, int id, string name)
    {
        return (await client.PutAsJsonAsync($"{ChatUrl}/groups/{id}", new { name })).StatusCode;
    }

    private static async Task<HttpStatusCode> AddMembersAsync(HttpClient client, int id, params int[] userIds)
    {
        return (await client.PostAsJsonAsync($"{ChatUrl}/groups/{id}/members", new { userIds })).StatusCode;
    }

    private static async Task<HttpStatusCode> LeaveAsync(HttpClient client, int id)
    {
        return (await client.PostAsync($"{ChatUrl}/groups/{id}/leave", null)).StatusCode;
    }

    private static async Task<HttpStatusCode> DeleteAsync(HttpClient client, string path)
    {
        return (await client.DeleteAsync($"{ChatUrl}/{path}")).StatusCode;
    }

    private Task<HttpClient> CreateStaffAsync() => CreateMemberAsync(AppRoles.Staff);

    private Task<HttpClient> CreateAdminAsync() => CreateMemberAsync(AppRoles.Staff, AppRoles.Admin);

    // ApiFactory tạo tài khoản thẳng bằng Identity, nên phải tự thêm vào kênh Thông báo như lúc tạo nhân viên thật.
    private async Task<HttpClient> CreateMemberAsync(params string[] roles)
    {
        var client = await _factory.CreateClientWithRolesAsync(roles);
        await using var db = _database.CreateContext();
        await AnnouncementChannel.AddMemberAsync(db, GetUserId(client));
        return client;
    }

    private async Task LockAsync(int userId)
    {
        await using var db = _database.CreateContext();
        await db.Users.Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.LockoutEnd, AppUser.LockedForever));
    }

    private static string GetToken(HttpClient client) => client.DefaultRequestHeaders.Authorization!.Parameter!;

    private static int GetUserId(HttpClient client)
    {
        return int.Parse(new JwtSecurityTokenHandler().ReadJwtToken(GetToken(client)).Subject);
    }

    private static async Task<T> GetAsync<T>(HttpClient client, string path)
    {
        return (await client.GetFromJsonAsync<T>($"{ChatUrl}/{path}", JsonOptions))!;
    }

    private static Task<List<ConversationDto>> GetConversationsAsync(HttpClient client)
    {
        return GetAsync<List<ConversationDto>>(client, "conversations");
    }

    private static async Task<ConversationDto> OpenDirectAsync(HttpClient client, HttpClient other)
    {
        var response = await client.PostAsJsonAsync($"{ChatUrl}/direct", new { userId = GetUserId(other) });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ConversationDto>(JsonOptions))!;
    }

    private static Task<HttpResponseMessage> SendAsync(HttpClient client, int conversationId, string content)
    {
        return client.PostAsJsonAsync($"{ChatUrl}/conversations/{conversationId}/messages", new { content });
    }

    private static async Task<MessageDto> SendOkAsync(HttpClient client, int conversationId, string content)
    {
        var response = await SendAsync(client, conversationId, content);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<MessageDto>(JsonOptions))!;
    }

    private static async Task<HttpStatusCode> MarkReadAsync(HttpClient client, int conversationId, int messageId)
    {
        var response = await client.PostAsJsonAsync(
            $"{ChatUrl}/conversations/{conversationId}/read", new { messageId });
        return response.StatusCode;
    }

    // Tự nói chuyện với SignalR qua WebSocket, để không phải cài thêm thư viện chỉ cho test.
    // SignalR ngăn cách các tin bằng ký tự 0x1E, và bắt đầu bằng một tin chào để chọn kiểu JSON.
    private async Task<WebSocket> ConnectHubAsync(string token)
    {
        var client = _factory.Server.CreateWebSocketClient();
        var socket = await client.ConnectAsync(
            new Uri(_factory.Server.BaseAddress, $"/hubs/chat?access_token={token}"), CancellationToken.None);
        await socket.SendAsync(
            Encoding.UTF8.GetBytes("{\"protocol\":\"json\",\"version\":1}\u001e"),
            WebSocketMessageType.Text, true, CancellationToken.None);
        Assert.Equal("{}\u001e", await ReceiveAsync(socket));
        return socket;
    }

    // Bỏ qua các tin "ping" mà SignalR gửi định kỳ để giữ kết nối.
    private static async Task<string> WaitForEventAsync(WebSocket socket)
    {
        while (true)
        {
            var text = await ReceiveAsync(socket);
            if (text.Contains("\"type\":1"))
            {
                return text;
            }
        }
    }

    private static async Task<string> ReceiveAsync(WebSocket socket)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        var buffer = new byte[4096];
        var result = await socket.ReceiveAsync(buffer, timeout.Token);
        return Encoding.UTF8.GetString(buffer, 0, result.Count);
    }
}
