using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using WebsiteTmdt.Api.Data;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Tests;

// Mỗi test chạy trong một transaction không commit, nên hàng mẫu tự mất, không ảnh hưởng test khác.
[Collection(nameof(DatabaseCollection))]
public class SampleCatalogSeederTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;
    private readonly TestDatabase _database;

    public SampleCatalogSeederTests(ApiFactory factory, TestDatabase database)
    {
        _factory = factory;
        _database = database;
    }

    [Fact]
    public async Task Seed_Twice_AddsFiveCategoriesAndTwentyProductsOnce()
    {
        await using var db = _database.CreateContext();
        await using var transaction = await db.Database.BeginTransactionAsync();
        // Có sẵn dữ liệu, giống database đang dùng.
        var oldCategory = new Category { Name = Guid.NewGuid().ToString() };
        db.Categories.Add(oldCategory);
        await db.SaveChangesAsync();
        var categoryCount = await db.Categories.CountAsync();
        var productCount = await db.Products.CountAsync();

        await SeedAsync(db);
        await SeedAsync(db);

        Assert.Equal(categoryCount + 5, await db.Categories.CountAsync());
        Assert.Equal(productCount + 20, await db.Products.CountAsync());
        Assert.True(await db.Categories.AnyAsync(c => c.Id == oldCategory.Id));
    }

    [Fact]
    public async Task Seed_EveryProductHasAnImageThatOpens()
    {
        await using var db = _database.CreateContext();
        await using var transaction = await db.Database.BeginTransactionAsync();

        await SeedAsync(db);

        var imageUrls = await db.Products
            .Where(p => p.Category.Name.EndsWith("(mẫu)"))
            .Select(p => p.ImageUrl)
            .ToListAsync();
        Assert.Equal(20, imageUrls.Distinct().Count());
        var client = _factory.CreateClient();
        foreach (var imageUrl in imageUrls)
        {
            Assert.NotEmpty(await client.GetByteArrayAsync(imageUrl));
        }
    }

    // Người dùng xóa bớt hàng mẫu và sửa tên một món, chạy lại API thì phải giữ nguyên như vậy.
    [Fact]
    public async Task Seed_AfterUserChanges_KeepsThem()
    {
        await using var db = _database.CreateContext();
        await using var transaction = await db.Database.BeginTransactionAsync();
        await SeedAsync(db);
        var samples = await db.Products
            .Include(p => p.Variants)
            .Where(p => p.Category.Name.EndsWith("(mẫu)"))
            .ToListAsync();
        samples[0].Name = "Tên đã sửa";
        db.ProductVariants.RemoveRange(samples.Skip(1).SelectMany(p => p.Variants));
        db.Products.RemoveRange(samples.Skip(1));
        await db.SaveChangesAsync();
        var productCount = await db.Products.CountAsync();

        await SeedAsync(db);

        Assert.Equal(productCount, await db.Products.CountAsync());
    }

    // Tên danh mục là duy nhất, nên trùng tên thì phải dùng lại danh mục cũ thay vì báo lỗi.
    [Fact]
    public async Task Seed_WhenCategoryNameExists_ReusesIt()
    {
        await using var db = _database.CreateContext();
        await using var transaction = await db.Database.BeginTransactionAsync();
        var category = new Category { Name = "Gia vị (mẫu)" };
        db.Categories.Add(category);
        await db.SaveChangesAsync();

        await SeedAsync(db);

        Assert.Equal(4, await db.Products.CountAsync(p => p.CategoryId == category.Id));
    }

    private async Task SeedAsync(AppDbContext db)
    {
        var imageStorage = _factory.Services.GetRequiredService<ProductImageStorage>();
        await SampleCatalogSeeder.SeedAsync(db, imageStorage, FindImageFolder());
    }

    // Test chạy trong thư mục bin, nên phải đi ngược lên tới khi gặp thư mục ảnh trong mã nguồn.
    private static string FindImageFolder()
    {
        var folder = new DirectoryInfo(AppContext.BaseDirectory);
        while (folder != null)
        {
            var path = Path.Combine(folder.FullName, "WebsiteTmdt.Api", "Data", "SampleImages");
            if (Directory.Exists(path))
            {
                return path;
            }

            folder = folder.Parent;
        }

        throw new DirectoryNotFoundException("Không tìm thấy thư mục Data/SampleImages.");
    }
}
