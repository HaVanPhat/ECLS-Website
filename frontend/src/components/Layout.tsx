import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useAutoLogout } from '../useAutoLogout.ts'
import Footer from './Footer.tsx'
import Header from './Header.tsx'

// Khung chung của mọi trang. Outlet là chỗ trang con hiện ra.
export default function Layout() {
  useAutoLogout()
  // Banner trang chủ rộng hết màn hình, nên trang chủ tự lo phần lề.
  const isHome = useLocation().pathname === '/'

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className={isHome ? 'flex-1' : 'mx-auto w-full max-w-6xl flex-1 px-4 py-6'}>
        <Outlet />
      </main>
      <Footer />
      {/* Sang trang mới thì về đầu trang, bấm Quay lại thì về đúng chỗ cũ. */}
      <ScrollRestoration />
    </div>
  )
}
