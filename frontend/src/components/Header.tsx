import { Link, useLocation } from 'react-router'
import { useAuthStore, useIsStaff } from '../authStore.ts'
import { useCartItems } from '../cartStore.ts'
import { useUnreadChatCount } from '../useUnreadChatCount.ts'
import { useUnseenTaskCount } from '../useUnseenTaskCount.ts'
import HeaderToggle from './HeaderToggle.tsx'
import Icon from './Icon.tsx'
import MainNav from './MainNav.tsx'
import SearchBox from './SearchBox.tsx'
import UserMenu from './UserMenu.tsx'

// Header chung của mọi trang, kể cả trang quản trị. Chỉ thanh menu bên dưới là khác nhau.
export default function Header() {
  const session = useAuthStore((state) => state.session)
  const isStaff = useIsStaff()
  // Số món khác nhau trong giỏ, không phải tổng số lượng.
  const cartCount = useCartItems().length
  const unseenCount = useUnseenTaskCount() + useUnreadChatCount()
  const location = useLocation()

  // Nhớ trang đang xem để đăng nhập xong thì quay lại đúng trang đó.
  // Đang ở trang đăng nhập hoặc đăng ký thì giữ nguyên trang đã nhớ trước đó.
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register'
  const loginState = isAuthPage ? location.state : { from: location.pathname + location.search }

  return (
    <header>
      <div className="bg-linear-to-b from-[#0f56c9] to-brand text-white">
        <div className="mx-auto max-w-6xl px-4 pt-2 pb-3">
          <div className="flex flex-wrap justify-end gap-x-5 text-sm">
            <p className="mr-auto">Bản demo, không nhận đơn thật</p>
            {!isStaff && (
              <Link to="/orders" className="hidden hover:underline sm:inline">
                Theo dõi đơn hàng
              </Link>
            )}
            <Link to="/about" className="hover:underline">
              Giới thiệu
            </Link>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-3 md:gap-x-6">
            <Link to="/">
              {/* width, height cho trình duyệt biết tỉ lệ logo, để giữ sẵn chỗ khi ảnh chưa tải xong. */}
              <img
                src="/logo-ngang-trang.svg"
                alt="ECLS, về trang chủ"
                width={1184}
                height={192}
                className="h-9 w-auto sm:h-12"
              />
            </Link>

            {/* Trên điện thoại, ô tìm kiếm xuống dòng riêng cho đủ rộng. */}
            <div className="order-last w-full md:order-none md:w-auto md:min-w-48 md:flex-1">
              <SearchBox />
            </div>

            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 text-sm whitespace-nowrap md:text-base">
              {isStaff ? (
                <HeaderToggle to="/admin" unseenCount={unseenCount}>
                  Quản trị
                </HeaderToggle>
              ) : (
                <HeaderToggle to="/cart">
                  <Icon name="cart" className="size-5" />
                  {/* Điện thoại hẹp nên chỉ hiện biểu tượng, chữ vẫn còn cho trình đọc màn hình. */}
                  <span className="sr-only sm:not-sr-only">Giỏ hàng</span>
                  {cartCount > 0 && ` (${cartCount})`}
                </HeaderToggle>
              )}
              {session ? (
                // key để đổi sang tài khoản khác thì menu bắt đầu lại ở trạng thái đóng.
                <UserMenu key={session.user.id} user={session.user} />
              ) : (
                <Link
                  to="/login"
                  state={loginState}
                  className="flex items-center gap-2 rounded-full px-3 py-2.5 font-semibold hover:bg-white/15"
                >
                  <Icon name="user" className="size-5" />
                  <span className="sr-only sm:not-sr-only">Đăng nhập</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
      <MainNav />
    </header>
  )
}
