import { Link } from 'react-router'
import Icon from './Icon.tsx'

// Hiện khi chưa có món nào, ở trang giỏ hàng và trang đặt hàng.
export default function EmptyCart() {
  return (
    <div className="rounded-xl bg-white px-4 py-12 text-center shadow-sm">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-brand-light text-brand-vivid">
        <Icon name="cart" className="size-10" />
      </span>
      <p className="mt-4 mb-5 text-lg font-semibold">Giỏ hàng đang trống</p>
      <Link to="/products" className="btn-primary px-6 py-2.5">
        Xem sản phẩm
      </Link>
    </div>
  )
}
