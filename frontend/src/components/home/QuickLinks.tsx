import { Link } from 'react-router'
import { useIsStaff } from '../../authStore.ts'
import Icon, { type IconName } from '../Icon.tsx'

type QuickLink = { to: string; icon: IconName; label: string }

const customerLinks: QuickLink[] = [
  { to: '/products', icon: 'grid', label: 'Tất cả sản phẩm' },
  { to: '/orders', icon: 'orders', label: 'Đơn của tôi' },
  { to: '/addresses', icon: 'addressBook', label: 'Sổ địa chỉ' },
  { to: '/cart', icon: 'cart', label: 'Giỏ hàng' },
  { to: '/profile', icon: 'user', label: 'Trang cá nhân' },
  { to: '/about', icon: 'info', label: 'Giới thiệu' },
]

// Nhân viên không mua hàng, nên lối tắt của họ là các trang quản trị.
const staffLinks: QuickLink[] = [
  { to: '/products', icon: 'grid', label: 'Tất cả sản phẩm' },
  { to: '/admin/orders', icon: 'orders', label: 'Xử lý đơn hàng' },
  { to: '/admin/products', icon: 'package', label: 'Quản lý sản phẩm' },
  { to: '/admin/tasks', icon: 'check', label: 'Công việc' },
  { to: '/profile', icon: 'user', label: 'Trang cá nhân' },
  { to: '/about', icon: 'info', label: 'Giới thiệu' },
]

// Hàng nút lối tắt dưới banner.
export default function QuickLinks() {
  const links = useIsStaff() ? staffLinks : customerLinks

  return (
    <nav aria-label="Lối tắt" className="mt-3 grid grid-cols-3 gap-3 lg:grid-cols-6">
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          className="flex flex-col items-center gap-2 rounded-xl bg-white p-3 text-center text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:text-left"
        >
          <Icon name={link.icon} className="size-7 text-brand-vivid" />
          {link.label}
        </Link>
      ))}
    </nav>
  )
}
