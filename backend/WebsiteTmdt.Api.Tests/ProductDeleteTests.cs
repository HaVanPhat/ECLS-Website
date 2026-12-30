using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Dtos;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Tests;

// Test ẩn, hiện và xóa sản phẩm qua API thật.
[Collection(nameof(DatabaseCollection))]
public class ProductDeleteTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    private readonly TestDatabase _database;

    public ProductDeleteTests(ApiFactory factory, TestDatabase database)
    {
        _factory = factory;
        _database = database;
    }

    [Fact]
    public async Task HideAndShow_ChangeWhatCustomersSee_AndAreLogged()
    {
        var staff = await _factory.CreateClientWithRolesAsync(AppRoles.Staff);
        var (productId, _) = await AddProductAsync();

        Assert.Equal(HttpStatusCode.NoContent, await PostAsync(staff, productId, "hide"));
        Assert.Equal(HttpStatusCode.NotFound, (await staff.GetAsync($"/api/products/{productId}")).StatusCode);

        // Ẩn thêm lần nữa thì không có gì đổi, nên không ghi nhật ký lần hai.
        Assert.Equal(HttpStatusCode.NoContent, await PostAsync(staff, productId, "hide"));
        Assert.Equal(HttpStatusCode.NoContent, await PostAsync(staff, productId, "show"));
        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync($"/api/products/{productId}")).StatusCode);

        Assert.Equal([ActivityAction.ProductHidden, ActivityAction.ProductShown], await GetActionsAsync(productId));
    }

    [Fact]
    public async Task Delete_ProductWithoutOrders_RemovesProductVariantsAndImage()
    {
        var staff = await _factory.CreateClientWithRolesAsync(AppRoles.Staff);
        var (productId, variantId) = await AddProductAsync();
        byte[] png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4, 5];
        using var form = new MultipartFormDataContent { { new ByteArrayContent(png), "file", "anh.png" } };
        (await staff.PutAsync($"/api/admin/products/{productId}/image", form)).EnsureSuccessStatusCode();
        var product = await staff.GetFromJsonAsync<ManageProductDetailDto>($"/api/admin/products/{productId}");

        Assert.Equal(HttpStatusCode.NoContent, await DeleteAsync(staff, productId));

        await using var db = _database.CreateContext();
        Assert.False(await db.Products.AnyAsync(p => p.Id == productId));
        Assert.False(await db.ProductVariants.AnyAsync(v => v.Id == variantId));
        Assert.Equal(HttpStatusCode.NotFound, (await staff.GetAsync(product!.ImageUrl)).StatusCode);
        Assert.Contains(ActivityAction.ProductDeleted, await GetActionsAsync(productId));
        // Xóa lần nữa thì sản phẩm không còn.
        Assert.Equal(HttpStatusCode.NotFound, await DeleteAsync(staff, productId));
    }

    // Đơn cũ phải giữ nguyên, nên bị từ chối và không mất gì, kể cả phân loại chưa ai mua.
    [Fact]
    public async Task Delete_ProductInOrder_Returns409AndKeepsEverything()
    {
        var staff = await _factory.CreateClientWithRolesAsync(AppRoles.Staff);
        var (productId, variantId) = await AddProductAsync();
        var customerId = await _database.AddUserAsync();
        await using var db = _database.CreateContext();
        db.ProductVariants.Add(new ProductVariant
        {
            ProductId = productId, Name = "Chưa ai mua", Price = 1000, StockQuantity = 1
        });
        db.Orders.Add(new Order
        {
            CustomerId = customerId,
            ReceiverName = "Khách test",
            ReceiverPhone = "0900000000",
            ReceiverAddress = "Địa chỉ test",
            Subtotal = 50_000,
            ShippingFee = 0,
            TotalAmount = 50_000,
            Status = OrderStatus.Cancelled,
            Items = [new OrderItem { ProductVariantId = variantId, UnitPrice = 50_000, Quantity = 1 }]
        });
        await db.SaveChangesAsync();

        Assert.Equal(HttpStatusCode.Conflict, await DeleteAsync(staff, productId));

        Assert.Equal(2, await db.ProductVariants.CountAsync(v => v.ProductId == productId));
        Assert.Empty(await GetActionsAsync(productId));
    }

    private async Task<(int ProductId, int VariantId)> AddProductAsync()
    {
        var variantId = await _database.AddVariantAsync();
        await using var db = _database.CreateContext();
        var productId = await db.ProductVariants
            .Where(v => v.Id == variantId).Select(v => v.ProductId).SingleAsync();
        return (productId, variantId);
    }

    private static async Task<HttpStatusCode> PostAsync(HttpClient client, int productId, string action)
    {
        return (await client.PostAsync($"/api/admin/products/{productId}/{action}", null)).StatusCode;
    }

    private static async Task<HttpStatusCode> DeleteAsync(HttpClient client, int productId)
    {
        return (await client.DeleteAsync($"/api/admin/products/{productId}")).StatusCode;
    }

    // TargetId dùng chung cho nhiều loại, nên phải lọc thêm theo tên hành động.
    private async Task<List<ActivityAction>> GetActionsAsync(int productId)
    {
        await using var db = _database.CreateContext();
        return await db.ActivityLogs
            .Where(l => l.TargetId == productId
                && (l.Action == ActivityAction.ProductHidden
                    || l.Action == ActivityAction.ProductShown
                    || l.Action == ActivityAction.ProductDeleted))
            .OrderBy(l => l.Id)
            .Select(l => l.Action)
            .ToListAsync();
    }
}
