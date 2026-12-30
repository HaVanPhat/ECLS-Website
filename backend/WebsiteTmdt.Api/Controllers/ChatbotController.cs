using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Chatbot cho khách, không cần đăng nhập. Chỉ tra cứu đơn mới cần.
[ApiController]
[Route("api/chatbot")]
public class ChatbotController : ControllerBase
{
    // Tên của giới hạn số lượt, khai báo trong Program.cs.
    public const string RateLimitPolicy = "chatbot";

    private readonly ChatbotService _chatbotService;
    private readonly FaqStore _faqStore;

    public ChatbotController(ChatbotService chatbotService, FaqStore faqStore)
    {
        _chatbotService = chatbotService;
        _faqStore = faqStore;
    }

    // Không gọi AI, nên vẫn dùng được khi AI lỗi hoặc hết lượt.
    [HttpGet("faqs")]
    public ActionResult<IReadOnlyList<FaqDto>> GetFaqs()
    {
        return Ok(_faqStore.Items);
    }

    [HttpPost("messages")]
    [EnableRateLimiting(RateLimitPolicy)]
    public async Task<ActionResult<ChatbotReplyDto>> Ask(ChatbotRequest request)
    {
        // Mã khách luôn lấy từ vé đăng nhập, không nhận từ trình duyệt hay từ AI.
        int? customerId = User.IsInRole(AppRoles.Customer) ? int.Parse(User.FindFirstValue("sub")!) : null;
        return await _chatbotService.ReplyAsync(request, customerId);
    }
}
