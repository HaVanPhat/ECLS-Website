using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Services;

// Logic xem sản phẩm dành cho khách, nên không bao giờ trả về hàng đã ẩn.
public class ProductService
{
    // Cách SQL Server so sánh chữ khi tìm: CI là không phân biệt hoa thường,
    // AI là không phân biệt dấu. Kiểu này cũng coi đ và d là một.
    private const string SearchCollation = "Latin1_General_100_CI_AI";

    // Đủ để khách chọn mà khung chat không quá dài.
    private const int MaxChatbotProducts = 5;

    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<ProductListItemDto>> GetListAsync(ProductQuery query)
    {
        // Mới chỉ ghép dần điều kiện, chưa chạy câu lệnh nào xuống database.
        var products = VisibleProducts();

        if (query.CategoryId != null)
        {
            products = products.Where(p => p.CategoryId == query.CategoryId);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var keyword = query.Search.Trim();
            // Chỉ đổi cách so sánh trong câu tìm này, không đổi cột trong database.
            products = products.Where(p =>
                EF.Functions.Collate(p.Name, SearchCollation).Contains(keyword));
        }

        // Đếm trước khi cắt trang, vì cần tổng số của mọi trang.
        var totalItems = await products.CountAsync();

        var items = await products
            // Hàng mới lên trước. Thêm Id để hai sản phẩm cùng giờ tạo
            // luôn giữ thứ tự, không bị lặp hoặc sót khi chuyển trang.
            .OrderByDescending(p => p.CreatedAt)
            .ThenByDescending(p => p.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(p => new ProductListItemDto
            {
                Id = p.Id,
                Name = p.Name,
                ProducerName = p.ProducerName,
                Unit = p.Unit,
                ImageUrl = p.ImageUrl,
                MinPrice = p.Variants.Where(v => !v.IsHidden).Min(v => v.Price),
                MaxPrice = p.Variants.Where(v => !v.IsHidden).Max(v => v.Price),
                InStock = p.Variants.Any(v => !v.IsHidden && v.StockQuantity > 0)
            })
            .ToListAsync();

        return new PagedResult<ProductListItemDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalItems = totalItems
        };
    }

    // Trả null khi không tìm thấy hoặc sản phẩm đã ẩn.
    public async Task<ProductDetailDto?> GetByIdAsync(int id)
    {
        return await VisibleProducts()
            .Where(p => p.Id == id)
            .Select(p => new ProductDetailDto
            {
                Id = p.Id,
                CategoryId = p.CategoryId,
                CategoryName = p.Category.Name,
                Name = p.Name,
                Description = p.Description,
                ProducerName = p.ProducerName,
                Unit = p.Unit,
                ImageUrl = p.ImageUrl,
                Variants = p.Variants
                    .Where(v => !v.IsHidden)
                    .OrderBy(v => v.Price)
                    .ThenBy(v => v.Id)
                    .Select(v => new ProductVariantDto
                    {
                        Id = v.Id,
                        Name = v.Name,
                        Price = v.Price,
                        StockQuantity = v.StockQuantity
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();
    }

    // Tìm cho chatbot: tìm cả trong mô tả và lọc theo giá, vì khách thường hỏi "quà dưới 200 nghìn".
    // Card dùng để hiện trên web. ForAi là phần gửi cho AI, chỉ có thông tin ai cũng xem được.
    public async Task<List<(ProductListItemDto Card, object ForAi)>> SearchForChatbotAsync(
        string? keyword, string? category, decimal? maxPrice)
    {
        var products = VisibleProducts();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var word = keyword.Trim();
            products = products.Where(p =>
                EF.Functions.Collate(p.Name, SearchCollation).Contains(word)
                || EF.Functions.Collate(p.Description!, SearchCollation).Contains(word)
                || EF.Functions.Collate(p.Category.Name, SearchCollation).Contains(word));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            var name = category.Trim();
            products = products.Where(p => EF.Functions.Collate(p.Category.Name, SearchCollation).Contains(name));
        }

        if (maxPrice != null)
        {
            products = products.Where(p => p.Variants.Any(v => !v.IsHidden && v.Price <= maxPrice));
        }

        var found = await products
            // Còn hàng lên trước, rồi tới hàng mới.
            .OrderByDescending(p => p.Variants.Any(v => !v.IsHidden && v.StockQuantity > 0))
            .ThenByDescending(p => p.Id)
            .Take(MaxChatbotProducts)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.Description,
                p.ProducerName,
                p.Unit,
                p.ImageUrl,
                Category = p.Category.Name,
                Variants = p.Variants
                    .Where(v => !v.IsHidden)
                    .OrderBy(v => v.Price)
                    .Select(v => new { v.Name, v.Price, v.StockQuantity })
                    .ToList()
            })
            .ToListAsync();

        return found.Select(p => (
            new ProductListItemDto
            {
                Id = p.Id,
                Name = p.Name,
                ProducerName = p.ProducerName,
                Unit = p.Unit,
                ImageUrl = p.ImageUrl,
                MinPrice = p.Variants.Min(v => v.Price),
                MaxPrice = p.Variants.Max(v => v.Price),
                InStock = p.Variants.Any(v => v.StockQuantity > 0)
            },
            (object)new
            {
                p.Name,
                p.Category,
                p.ProducerName,
                p.Unit,
                // Mô tả dài thì cắt bớt, để mỗi lượt hỏi không tốn quá nhiều dung lượng miễn phí.
                Description = p.Description?.Length > 300 ? p.Description[..300] : p.Description,
                p.Variants
            })).ToList();
    }

    // Quy tắc "khách được thấy" đặt một chỗ để danh sách và chi tiết luôn giống nhau.
    // Mọi phân loại đều ẩn thì không còn gì để mua, nên cũng coi như ẩn.
    private IQueryable<Product> VisibleProducts()
    {
        return _db.Products.Where(p => !p.IsHidden && p.Variants.Any(v => !v.IsHidden));
    }
}
