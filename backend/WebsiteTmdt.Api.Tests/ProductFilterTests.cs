using System.Net;
using System.Net.Http.Json;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Tests;

// Test bộ lọc giá, tồn kho, hiển thị của trang quản lý sản phẩm, gọi qua API thật.
[Collection(nameof(DatabaseCollection))]
public class ProductFilterTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    private readonly TestDatabase _database;

    public ProductFilterTests(ApiFactory factory, TestDatabase database)
    {
        _factory = factory;
        _database = database;
    }

    [Fact]
    public async Task List_FiltersByPriceStockAndVisibility()
    {
        var staff = await _factory.CreateClientWithRolesAsync(AppRoles.Staff);

        // Danh mục riêng của test này, để sản phẩm của test khác không lẫn vào kết quả.
        await using var db = _database.CreateContext();
        var category = new Category { Name = Guid.NewGuid().ToString() };
        var twoPrices = NewProduct(category, false, (50_000, 0), (220_000, 5));
        var middle = NewProduct(category, true, (150_000, 3));
        var soldOut = NewProduct(category, false, (100_000, 0), (300_000, 0));
        db.Products.AddRange(twoPrices, middle, soldOut);
        await db.SaveChangesAsync();

        async Task<int[]> GetIdsAsync(string filter)
        {
            var page = await staff.GetFromJsonAsync<PagedResult<ManageProductListItemDto>>(
                $"/api/admin/products?categoryId={category.Id}{filter}");
            Assert.Equal(page!.Items.Count, page.TotalItems);
            return page.Items.Select(p => p.Id).Order().ToArray();
        }

        Assert.Equal([twoPrices.Id, middle.Id, soldOut.Id], await GetIdsAsync(""));
        // Tính cả hai đầu. Sản phẩm giá 50.000 và 220.000 không có phân loại nào ở giữa nên không khớp.
        Assert.Equal([middle.Id, soldOut.Id], await GetIdsAsync("&minPrice=100000&maxPrice=150000"));
        Assert.Equal([twoPrices.Id, soldOut.Id], await GetIdsAsync("&minPrice=200000"));
        Assert.Equal([twoPrices.Id], await GetIdsAsync("&maxPrice=50000"));
        // Một phân loại còn hàng thì cả sản phẩm là còn hàng.
        Assert.Equal([twoPrices.Id, middle.Id], await GetIdsAsync("&stock=InStock"));
        Assert.Equal([soldOut.Id], await GetIdsAsync("&stock=OutOfStock"));
        Assert.Equal([middle.Id], await GetIdsAsync("&isHidden=true"));
        Assert.Equal([twoPrices.Id, soldOut.Id], await GetIdsAsync("&isHidden=false"));
        Assert.Equal([twoPrices.Id], await GetIdsAsync("&minPrice=200000&stock=InStock&isHidden=false"));
    }

    [Theory]
    [InlineData("minPrice=2&maxPrice=1")]
    [InlineData("minPrice=-1")]
    [InlineData("stock=abc")]
    [InlineData("isHidden=abc")]
    public async Task List_WhenFilterIsInvalid_Returns400(string query)
    {
        var staff = await _factory.CreateClientWithRolesAsync(AppRoles.Staff);

        Assert.Equal(HttpStatusCode.BadRequest, (await staff.GetAsync("/api/admin/products?" + query)).StatusCode);
    }

    private static Product NewProduct(Category category, bool isHidden, params (decimal Price, int Stock)[] variants)
    {
        return new Product
        {
            Name = "Chè test",
            ProducerName = "Cơ sở test",
            Unit = "gói",
            IsHidden = isHidden,
            Category = category,
            Variants = variants
                .Select((v, i) => new ProductVariant { Name = $"Loại {i}", Price = v.Price, StockQuantity = v.Stock })
                .ToList()
        };
    }
}
