import { NavLink, useLocation, useMatch } from 'react-router'
import { useIsAdmin, useIsStaff } from '../authStore.ts'
import { useUnreadChatCount } from '../useUnreadChatCount.ts'
import { useUnseenTaskCount } from '../useUnseenTaskCount.ts'
import Icon, { type IconName } from './Icon.tsx'
import ShopNav from './ShopNav.tsx'
import UnseenBadge from './UnseenBadge.tsx'

type MenuItem = { to: string; label: string; icon: IconName }

const adminMenu: MenuItem[] = [
  { to: '/admin/orders', label: 'Đơn hàng', icon: 'orders' },
  { to: '/admin/products', label: 'Sản phẩm', icon: 'package' },
  { to: '/admin/categories', label: 'Danh mục', icon: 'tags' },
  { to: '/admin/tasks', label: 'Công việc', icon: 'check' },
  { to: '/admin/chat', label: 'Chat', icon: 'chat' },
  { to: '/admin/revenue', label: 'Doanh thu', icon: 'revenue' },
  { to: '/admin/accounts', label: 'Tài khoản', icon: 'accounts' },
  { to: '/admin/activities', label: 'Lịch sử', icon: 'history' },
]

const profileMenu: MenuItem[] = [
  { to: '/profile', label: 'Thông tin', icon: 'user' },
  { to: '/profile/settings', label: 'Cài đặt', icon: 'settings' },
]

// Nhân viên thấy mọi mục, trừ Doanh thu.
const staffMenu = adminMenu.filter((item) => item.to !== '/admin/revenue')

// Thanh menu dưới header, đổi theo trang đang mở: quản trị, trang cá nhân, còn lại là danh mục sản phẩm.
export default function MainNav() {
  const { pathname } = useLocation()
  const isStaff = useIsStaff()
  const isAdmin = useIsAdmin()
  const isAdminPage = isStaff && pathname.startsWith('/admin')
  // Những mục có số ở góc.
  const badges: Record<string, { count: number; label: string } | undefined> = {
    '/admin/tasks': { count: useUnseenTaskCount(), label: 'việc chưa xem' },
    '/admin/chat': { count: useUnreadChatCount(), label: 'tin chưa đọc' },
  }
  const managementMenu = isAdmin ? adminMenu : staffMenu
  // Đang xem trang cá nhân của một tài khoản, mở từ trang quản trị.
  const accountId = useMatch('/admin/accounts/:id/*')?.params.id
  const accountMenu: MenuItem[] = [
    { to: `/admin/accounts/${accountId}`, label: 'Thông tin', icon: 'user' },
    // Chỉ quản trị viên thay đổi được tài khoản của người khác.
    ...(isAdmin ? [{ to: `/admin/accounts/${accountId}/settings`, label: 'Cài đặt', icon: 'settings' as const }] : []),
  ]

  let menu
  let menuName
  if (pathname.startsWith('/profile')) {
    menu = profileMenu
    menuName = 'Menu trang cá nhân'
  } else if (isAdminPage && accountId) {
    menu = accountMenu
    menuName = 'Menu tài khoản'
  } else if (isAdminPage) {
    menu = managementMenu
    menuName = 'Menu quản trị'
  } else {
    return <ShopNav />
  }

  return (
    <nav aria-label={menuName} className="flow-root bg-white shadow-sm">
      {/* overflow-x-auto cắt mọi thứ nằm ngoài khung. Nới khung lên trên 8px để số ở góc mục Công việc và Chat không bị cắt.
          flow-root ở thẻ nav giữ cho thanh menu không cao lên theo. */}
      <div className="mx-auto -mt-2 flex max-w-6xl overflow-x-auto px-4 pt-2">
        {/* NavLink tự biết mình có đang là trang hiện tại không.
            Mục đang chọn chỉ thêm gạch chân, không in đậm, vì chữ đậm rộng hơn sẽ đẩy các mục bên cạnh. */}
        {menu.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            // Mục Cài đặt nằm trong địa chỉ của mục Thông tin, nên Thông tin chỉ sáng khi đúng y địa chỉ.
            end={item.label === 'Thông tin'}
            // Chỉ mục có số mới có relative, nhờ vậy số ở góc luôn nằm trên nền của mục bên cạnh.
            className={({ isActive }) =>
              `flex items-center gap-2 border-y-4 border-transparent px-4 py-2 whitespace-nowrap font-medium hover:text-brand-vivid ${isActive ? 'border-b-brand-vivid text-brand-vivid' : ''} ${badges[item.to] ? 'relative' : ''}`
            }
          >
            <Icon name={item.icon} className="size-5" />
            {item.label}
            {badges[item.to] && <UnseenBadge {...badges[item.to]!} className="-top-2 -right-1" />}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
