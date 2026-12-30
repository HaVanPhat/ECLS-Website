import { Link } from 'react-router'
import EmptyState from './EmptyState.tsx'

// Hiện khi chưa có món nào, ở trang giỏ hàng và trang đặt hàng.
export default function EmptyCart() {
  return (
    <EmptyState icon="cart" text="Giỏ hàng đang trống">
      <Link to="/products" className="btn-primary px-6 py-2.5">
        Xem sản phẩm
      </Link>
    </EmptyState>
  )
}
