// Bấm vào người đã chọn thì bỏ chọn, chưa chọn thì thêm vào.
export function toggleId(ids: number[], id: number) {
  return ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id]
}
