import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { setProductHidden } from '../../api.ts'
import { formatPriceRange } from '../../format.ts'
import type { AdminProductListItem } from '../../types.ts'
import ProductImage from '../ProductImage.tsx'
import DeleteProductButton from './DeleteProductButton.tsx'

type ProductRowProps = {
  product: AdminProductListItem
  // Báo câu kết quả cho trang, vì ẩn hoặc xóa xong thì dòng này có thể biến mất khỏi danh sách.
  onDone: (message: string) => void
}

export default function ProductRow({ product, onDone }: ProductRowProps) {
  const queryClient = useQueryClient()
  const toggle = useMutation({
    mutationFn: () => setProductHidden(product.id, !product.isHidden),
    onSuccess: async () => {
      // Bỏ dữ liệu cũ của trang sửa, nếu không form ở đó còn ô ẩn, hiện cũ và bấm lưu sẽ đổi ngược lại.
      queryClient.removeQueries({ queryKey: ['admin-product', String(product.id)] })
      await queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      onDone(
        product.isHidden
          ? `Đã hiện lại "${product.name}".`
          : `Đã ẩn "${product.name}". Muốn xem lại thì chọn "Đang ẩn" ở bộ lọc.`,
      )
    },
  })

  return (
    <tr className="hover:bg-brand-light">
      <td className="px-4 py-3">
        <div className="w-24 text-xs">
          <ProductImage imageUrl={product.imageUrl} name={product.name} />
        </div>
      </td>
      <td className="min-w-48 px-4 py-3">
        <Link
          to={`/admin/products/${product.id}`}
          className="font-semibold wrap-anywhere text-brand-dark underline"
        >
          {product.name}
        </Link>
        <p className="text-sm text-gray-600">{product.variantCount} phân loại</p>
      </td>
      <td className="px-4 py-3">{product.categoryName}</td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        {formatPriceRange(product.minPrice, product.maxPrice)}
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        {product.totalStock > 0 ? (
          `${product.totalStock.toLocaleString('vi-VN')} ${product.unit}`
        ) : (
          <span className="font-semibold text-red-700">Hết hàng</span>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${product.isHidden ? 'bg-gray-200 text-gray-800' : 'bg-green-100 text-green-800'}`}
        >
          {product.isHidden ? 'Đang ẩn' : 'Đang bán'}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex min-w-40 flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            aria-label={`${product.isHidden ? 'Hiện' : 'Ẩn'}: ${product.name}`}
            disabled={toggle.isPending}
            onClick={() => toggle.mutate()}
            className="btn-secondary px-3 py-2"
          >
            {product.isHidden ? 'Hiện' : 'Ẩn'}
          </button>
          <DeleteProductButton product={product} onDeleted={() => onDone(`Đã xóa "${product.name}".`)} />
          {toggle.isError && (
            <p role="alert" className="w-full text-red-700">
              {toggle.error.message}
            </p>
          )}
        </div>
      </td>
    </tr>
  )
}
