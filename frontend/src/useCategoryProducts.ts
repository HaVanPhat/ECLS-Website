import { useQueries, useQuery } from '@tanstack/react-query'
import { getCategories, getProducts } from './api.ts'
import { findCategories } from './categoryDisplay.ts'

// Lấy sản phẩm của vài danh mục rồi xếp xen kẽ, để khối nào ở trang chủ cũng có đủ loại hàng.
// Danh mục đã bị xóa hoặc đổi tên thì được bỏ qua.
export function useCategoryProducts(categoryNames: string[], maxCount: number) {
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const categories = findCategories(categoriesQuery.data ?? [], categoryNames)

  const productQueries = useQueries({
    queries: categories.map(({ id }) => ({
      // Cùng tên dữ liệu với trang danh sách, nên bấm sang đó không phải tải lại.
      queryKey: ['products', String(id), '', 1],
      queryFn: () => getProducts(String(id), '', 1),
    })),
  })

  const lists = productQueries.map((query) => query.data?.items ?? [])
  const longest = Math.max(0, ...lists.map((list) => list.length))
  // Lấy món thứ nhất của mỗi danh mục, rồi món thứ hai, cứ thế tiếp.
  const mixed = Array.from({ length: longest }, (_, index) => lists.flatMap((list) => list[index] ?? [])).flat()

  return mixed.slice(0, maxCount)
}
