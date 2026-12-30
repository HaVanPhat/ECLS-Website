import { useQuery } from '@tanstack/react-query'
import { getProducts } from '../api.ts'
import ProductCard from './ProductCard.tsx'

type RelatedProductsProps = {
  categoryId: number
  // Sản phẩm đang xem, không gợi ý lại chính nó.
  currentId: number
}

// Vài món khác nằm dưới trang chi tiết: cùng danh mục đứng trước, thiếu thì lấy thêm từ danh mục khác.
export default function RelatedProducts({ categoryId, currentId }: RelatedProductsProps) {
  // Cùng tên dữ liệu với trang danh sách, nên bấm sang đó không phải tải lại.
  const sameCategoryQuery = useQuery({
    queryKey: ['products', String(categoryId), '', 1],
    queryFn: () => getProducts(String(categoryId), '', 1),
  })
  const allQuery = useQuery({ queryKey: ['products', '', '', 1], queryFn: () => getProducts('', '', 1) })

  const sameCategory = sameCategoryQuery.data?.items ?? []
  const others = (allQuery.data?.items ?? []).filter((item) => !sameCategory.some((same) => same.id === item.id))
  const products = [...sameCategory, ...others].filter((product) => product.id !== currentId).slice(0, 5)

  if (products.length === 0) return null

  return (
    <section className="mt-6 rounded-xl bg-linear-to-b from-brand to-brand-navy p-4">
      <h2 className="mb-3 text-xl font-bold text-white">Sản phẩm khác</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
