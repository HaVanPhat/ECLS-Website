using Microsoft.AspNetCore.Mvc;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Controllers;

// Tài liệu và chính sách công khai, không cần đăng nhập.
// Trang web và chatbot đọc chung một nguồn, nên không bao giờ nói khác nhau.
[ApiController]
[Route("api/documents")]
public class DocumentsController : ControllerBase
{
    private readonly DocumentStore _documentStore;

    public DocumentsController(DocumentStore documentStore)
    {
        _documentStore = documentStore;
    }

    [HttpGet]
    public ActionResult<List<DocumentLinkDto>> GetList()
    {
        return _documentStore.Items.Select(d => new DocumentLinkDto { Slug = d.Slug, Title = d.Title }).ToList();
    }

    [HttpGet("{slug}")]
    public ActionResult<DocumentDto> GetBySlug(string slug)
    {
        var document = _documentStore.Find(slug);
        return document == null ? NotFound() : document;
    }
}
