// Đưa chữ về dạng để so sánh khi tìm: chữ thường, bỏ dấu, đ thành d. Giống cách backend tìm sản phẩm.
export function toSearchText(text: string) {
  return (
    text
      .toLowerCase()
      // NFD tách "è" thành chữ "e" và dấu huyền, sau đó xóa các dấu.
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      // Chữ đ không tách được nên phải đổi riêng.
      .replaceAll('đ', 'd')
  )
}
