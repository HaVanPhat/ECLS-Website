using Microsoft.EntityFrameworkCore;
using WebsiteTmdt.Api.Models;
using WebsiteTmdt.Api.Services;

namespace WebsiteTmdt.Api.Data;

// Thêm 5 danh mục và 10 sản phẩm mẫu có ảnh. Chỉ gọi ở môi trường Development.
// Khác SampleDataSeeder ở chỗ: chạy được cả khi database đã có dữ liệu, chỉ thêm chứ không sửa, không xóa.
public static class SampleCatalogSeeder
{
    private const string SampleProducer = "Cơ sở sản xuất mẫu";

    public static async Task SeedAsync(AppDbContext db, ProductImageStorage imageStorage, string imageFolder)
    {
        var categories = CreateCategories();
        var products = categories.SelectMany(c => c.Products).ToList();

        // Còn ít nhất một sản phẩm của bộ này thì coi như đã nạp. Nhờ vậy chạy lại API không bị trùng,
        // và món nào người dùng đã xóa thì không tự hiện lại. Xét cả ảnh, vì tên có thể đã được sửa.
        var names = products.Select(p => p.Name).ToList();
        var imageUrls = products.Select(p => p.ImageUrl).ToList();
        if (await db.Products.AnyAsync(p => names.Contains(p.Name) || imageUrls.Contains(p.ImageUrl)))
        {
            return;
        }

        // Chép ảnh trước khi lưu: thiếu ảnh thì báo lỗi luôn, database chưa bị thêm gì.
        foreach (var product in products)
        {
            imageStorage.Import(Path.Combine(imageFolder, Path.GetFileName(product.ImageUrl!)));
        }

        foreach (var category in categories)
        {
            // Đã có danh mục trùng tên thì thêm sản phẩm vào đó, vì tên danh mục không được trùng.
            var existing = await db.Categories.FirstOrDefaultAsync(c => c.Name == category.Name);
            if (existing == null)
            {
                db.Categories.Add(category);
            }
            else
            {
                existing.Products.AddRange(category.Products);
            }
        }

        // Lưu một lần: lỗi giữa chừng thì không dòng nào được ghi.
        await db.SaveChangesAsync();
    }

    private static List<Category> CreateCategories()
    {
        return
        [
            new Category
            {
                Name = "Bánh kẹo (mẫu)",
                Products =
                [
                    CreateProduct("Kẹo lạc (mẫu)", "gói", "keo-lac.jpg", "Kẹo lạc cắt thanh.",
                        CreateVariant("200g", 35_000, 40),
                        CreateVariant("500g", 80_000, 15)),
                    CreateProduct("Bánh quy bơ (mẫu)", "hộp", "banh-quy-bo.jpg", "Bánh quy bơ hình tròn.",
                        CreateVariant("300g", 65_000, 22),
                        // Một phân loại hết hàng để thử giao diện chọn phân loại.
                        CreateVariant("600g", 120_000, 0))
                ]
            },
            new Category
            {
                Name = "Gia vị (mẫu)",
                Products =
                [
                    CreateProduct("Tương ớt (mẫu)", "chai", "tuong-ot.jpg", "Tương ớt đóng chai.",
                        CreateVariant("250ml", 25_000, 60),
                        CreateVariant("500ml", 45_000, 30)),
                    CreateProduct("Muối vừng (mẫu)", "lọ", "muoi-vung.jpg", "Vừng rang trộn muối, đựng trong lọ.",
                        CreateVariant("200g", 30_000, 45))
                ]
            },
            new Category
            {
                Name = "Đồ uống (mẫu)",
                Products =
                [
                    CreateProduct("Cà phê rang xay (mẫu)", "gói", "ca-phe-rang-xay.jpg", "Cà phê rang xay, dùng để pha phin.",
                        CreateVariant("250g", 75_000, 32),
                        CreateVariant("500g", 140_000, 20)),
                    CreateProduct("Nước ép cam (mẫu)", "chai", "nuoc-ep-cam.jpg", "Nước ép cam đóng chai.",
                        CreateVariant("330ml", 28_000, 48),
                        CreateVariant("1 lít", 70_000, 20))
                ]
            },
            new Category
            {
                Name = "Thủ công mỹ nghệ (mẫu)",
                Products =
                [
                    CreateProduct("Giỏ mây tre (mẫu)", "chiếc", "gio-may-tre.jpg", "Giỏ đan bằng mây tre, có quai xách.",
                        CreateVariant("Nhỏ", 120_000, 15),
                        CreateVariant("Lớn", 190_000, 8)),
                    CreateProduct("Khăn thổ cẩm (mẫu)", "chiếc", "khan-tho-cam.jpg", "Khăn dệt họa tiết thổ cẩm, có tua ở viền.",
                        CreateVariant("Mặc định", 180_000, 12))
                ]
            },
            new Category
            {
                Name = "Vật tư đóng gói (mẫu)",
                Products =
                [
                    CreateProduct("Thùng carton (mẫu)", "chiếc", "thung-carton.jpg", "Thùng carton để đóng gói hàng gửi đi.",
                        CreateVariant("20 x 15 x 10 cm", 4_000, 300),
                        CreateVariant("30 x 20 x 15 cm", 8_000, 200),
                        CreateVariant("40 x 30 x 20 cm", 14_000, 120)),
                    CreateProduct("Túi giấy kraft (mẫu)", "chiếc", "tui-giay-kraft.jpg", "Túi giấy kraft màu nâu, có quai.",
                        CreateVariant("Nhỏ", 3_000, 250),
                        CreateVariant("Lớn", 5_000, 180))
                ]
            }
        ];
    }

    private static Product CreateProduct(
        string name, string unit, string imageFile, string description, params ProductVariant[] variants)
    {
        return new Product
        {
            Name = name,
            Unit = unit,
            ProducerName = SampleProducer,
            Description = $"{description} Dữ liệu mẫu để chạy thử, ảnh là hình minh họa.",
            ImageUrl = $"{ProductImageStorage.BaseUrl}/{imageFile}",
            Variants = [.. variants]
        };
    }

    private static ProductVariant CreateVariant(string name, decimal price, int stockQuantity)
    {
        return new ProductVariant { Name = name, Price = price, StockQuantity = stockQuantity };
    }
}
