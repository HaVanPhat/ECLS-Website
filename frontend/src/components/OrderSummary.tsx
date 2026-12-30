import { Link } from 'react-router'
import type { OrderLine } from '../cartStore.ts'
import { formatPrice } from '../format.ts'
import ProductImage from './ProductImage.tsx'

type OrderSummaryProps = {
  lines: OrderLine[]
  total: number
  hasProblem: boolean
  // Đang mua ngay một món thì quay lại món đó, còn lại thì về giỏ hàng.
  editUrl: string
  editText: string
}

// Khối "Đơn hàng của bạn" ở trang đặt hàng.
export default function OrderSummary({ lines, total, hasProblem, editUrl, editText }: OrderSummaryProps) {
  return (
    // Trên điện thoại khối này lên trước form, để khách thấy tổng tiền rồi mới bấm đặt.
    <section className="rounded-xl bg-white p-4 shadow-sm md:p-6 max-lg:order-first lg:sticky lg:top-4">
      <h2 className="mb-4 text-lg font-bold">Đơn hàng của bạn</h2>
      <ul className="space-y-4">
        {lines.map((line) => (
          <li key={line.variantId} className="flex items-center gap-3">
            <div className="w-16 shrink-0 text-center text-xs">
              <ProductImage imageUrl={line.product?.imageUrl ?? null} name={line.product?.name ?? ''} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium wrap-anywhere">{line.product?.name ?? 'Sản phẩm không còn trên trang'}</p>
              <p className="text-sm text-gray-600">
                {line.variant && `${line.variant.name}, `}số lượng {line.quantity}
              </p>
              {line.problem && <p className="font-medium text-red-700">{line.problem}</p>}
            </div>
            {line.variant && (
              <p className="font-medium whitespace-nowrap">{formatPrice(line.variant.price * line.quantity)}</p>
            )}
          </li>
        ))}
      </ul>
      {!hasProblem && (
        <p className="mt-4 flex items-baseline justify-between border-t border-gray-200 pt-4 font-semibold">
          <span>Tổng tiền</span>
          <span className="text-2xl font-bold text-brand-vivid">{formatPrice(total)}</span>
        </p>
      )}
      <Link to={editUrl} className="mt-3 inline-block text-brand-dark underline">
        {editText}
      </Link>
    </section>
  )
}
