using System.ComponentModel.DataAnnotations;
using WebsiteTmdt.Api.Models;

namespace WebsiteTmdt.Api.Dtos;

public enum AccountStatus
{
    Active,
    Locked
}

// Điều kiện lọc của trang tài khoản. Điều kiện nào để trống thì không lọc theo điều kiện đó.
public class AccountQuery : IValidatableObject
{
    public AccountRole? Role { get; set; }
    public AccountStatus? Status { get; set; }

    // Ngày tạo tài khoản, tính cả ngày đầu và ngày cuối, theo giờ Việt Nam. Được bỏ trống một đầu.
    // Không dùng chung DateRangeQuery vì bên đó bắt buộc chọn ngày.
    [Range(typeof(DateOnly), "2000-01-01", "2100-12-31", ErrorMessage = "Ngày bắt đầu không hợp lệ.")]
    public DateOnly? From { get; set; }

    [Range(typeof(DateOnly), "2000-01-01", "2100-12-31", ErrorMessage = "Ngày kết thúc không hợp lệ.")]
    public DateOnly? To { get; set; }

    // Tìm theo email hoặc họ tên.
    [MaxLength(100, ErrorMessage = "Từ khóa tối đa 100 ký tự.")]
    public string? Search { get; set; }

    [Range(1, 10_000, ErrorMessage = "Số trang phải từ 1 đến 10000.")]
    public int Page { get; set; } = 1;

    [Range(1, 50, ErrorMessage = "Mỗi trang chỉ được từ 1 đến 50 tài khoản.")]
    public int PageSize { get; set; } = 20;

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (From > To)
        {
            yield return new ValidationResult("Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.", [nameof(From)]);
        }
    }
}

public class AccountDto
{
    public required int Id { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public required AccountRole Role { get; set; }

    // Chỉ tính khi quản trị viên khóa, không tính khóa tạm 5 phút do nhập sai mật khẩu.
    public required AccountStatus Status { get; set; }

    // false là tài khoản tạo bằng Google. Đưa lên nhân viên thì quản trị viên phải đặt mật khẩu ban đầu.
    public required bool HasPassword { get; set; }
    public required DateTime CreatedAt { get; set; }
}

// Trang cá nhân của một tài khoản, xem từ trang quản trị. Có thêm ảnh và giới thiệu so với một dòng trong danh sách.
// Cố ý không có số điện thoại, địa chỉ và đơn hàng của khách.
public class AccountDetailDto : AccountDto
{
    public required string? AvatarUrl { get; set; }
    public required string? Bio { get; set; }
}

// Các ô và điều kiện giống hệt lúc khách đăng ký, nên kế thừa để không viết lại.
// Tách class riêng để sau này thêm ô cho nhân viên thì form của khách không bị ảnh hưởng.
public class CreateStaffAccountRequest : RegisterRequest;

public class PromoteAccountRequest
{
    // Chỉ dùng khi tài khoản chưa có mật khẩu.
    [MinLength(8, ErrorMessage = "Mật khẩu phải có ít nhất 8 ký tự.")]
    [MaxLength(100, ErrorMessage = "Mật khẩu tối đa 100 ký tự.")]
    public string? Password { get; set; }
}
