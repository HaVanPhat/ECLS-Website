// Lấy ảnh từ bộ nhớ tạm khi bấm nút "Dán ảnh". Trình duyệt có thể hỏi người dùng cho phép đọc.
// Khác với Ctrl+V: lúc đó trình duyệt tự đưa ảnh cho trang nên không cần gọi hàm này.
export async function readClipboardImage() {
  // Trình duyệt chỉ cho đọc trên localhost hoặc trang HTTPS, và người dùng có thể từ chối.
  const items = await navigator.clipboard?.read().catch(() => undefined)
  if (!items) throw new Error('Trình duyệt không cho đọc ảnh đã sao chép. Hãy nhấn Ctrl+V để dán.')

  for (const item of items) {
    const type = item.types.find((itemType) => itemType.startsWith('image/'))
    if (type) return new File([await item.getType(type)], 'anh-dan', { type })
  }
  throw new Error('Chưa có ảnh nào được sao chép. Hãy sao chép ảnh rồi dán lại.')
}
