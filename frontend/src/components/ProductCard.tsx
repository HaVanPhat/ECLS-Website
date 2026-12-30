import { Link } from 'react-router'
import { useIsStaff } from '../authStore.ts'
import { formatPrice } from '../format.ts'
import type { ProductListItem } from '../types.ts'
import ProductImage from './ProductImage.tsx'

type ProductCardProps = {
  product: ProductListItem
}

export default function ProductCard({ product }: ProductCardProps) {
  const isStaff = useIsStaff()

  return (
    <Link
      to={`/products/${product.id}`}
      className="flex flex-col rounded-xl bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <ProductImage imageUrl={product.imageUrl} name={product.name} />
      {/* Tên luôn chiếm đúng 2 dòng, dài hơn thì cắt bớt. Nhờ vậy thẻ nào cũng cao bằng nhau. */}
      <h3 className="mt-2 line-clamp-2 min-h-[2lh] text-sm leading-snug font-semibold" title={product.name}>
        {product.name}
      </h3>
      <p className="mt-1 truncate text-xs text-brand-vivid">
        {/* Nhiều phân loại thì chỉ ghi giá thấp nhất cho gọn, giá từng loại có ở trang chi tiết. */}
        {product.minPrice !== product.maxPrice && 'Từ '}
        <span className="text-[0.95rem] font-bold">{formatPrice(product.minPrice)}</span> / {product.unit}
      </p>
      <p className="mt-1.5 mb-3 max-w-full self-start truncate rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">
        {product.producerName}
      </p>
      {/* mt-auto đẩy dòng này xuống đáy, để các ô cạnh nhau thẳng hàng. */}
      <span
        className={`mt-auto py-2 text-sm ${product.inStock ? 'btn-primary' : 'rounded-full bg-gray-200 text-center font-semibold text-gray-600'}`}
      >
        {!product.inStock ? 'Hết hàng' : isStaff ? 'Xem chi tiết' : 'Chọn mua'}
      </span>
    </Link>
  )
}
