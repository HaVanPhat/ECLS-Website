import { Link } from 'react-router'
import { useIsStaff } from '../authStore.ts'

const customerColumns = [
  {
    title: 'Mua hàng',
    links: [
      { to: '/products', label: 'Tất cả sản phẩm' },
      { to: '/cart', label: 'Giỏ hàng' },
      { to: '/orders', label: 'Đơn hàng của tôi' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { to: '/profile', label: 'Trang cá nhân' },
      { to: '/addresses', label: 'Sổ địa chỉ' },
    ],
  },
]

const staffColumns = [
  {
    title: 'Công việc',
    links: [
      { to: '/admin', label: 'Trang quản trị' },
      { to: '/products', label: 'Xem trang bán hàng' },
    ],
  },
  { title: 'Tài khoản', links: [{ to: '/profile', label: 'Trang cá nhân' }] },
]

export default function Footer() {
  const isStaff = useIsStaff()
  const columns = [
    ...(isStaff ? staffColumns : customerColumns),
    {
      title: 'Về website',
      links: [
        { to: '/about', label: 'Giới thiệu' },
        { to: '/documents', label: 'Tài liệu và chính sách' },
      ],
    },
  ]

  return (
    <footer>
      {!isStaff && (
        <div className="bg-linear-to-r from-[#0d4fc4] to-brand text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
            <p className="font-semibold md:text-lg">Đơn của bạn đang ở đâu?</p>
            <Link
              to="/orders"
              className="rounded-full bg-white px-5 py-2 font-semibold whitespace-nowrap text-brand hover:bg-brand-light"
            >
              Theo dõi đơn hàng
            </Link>
          </div>
        </div>
      )}
      <div className="bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-8 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <img src="/logo-ngang.svg" alt="ECLS" width={1184} height={192} className="h-12 w-auto" />
            <p className="mt-3 max-w-xs text-sm text-gray-600">
              Bản demo, không nhận đơn thật. Sản phẩm trên web là hàng mẫu.
            </p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <p className="mb-1 font-semibold">{column.title}</p>
              <ul className="text-sm text-gray-700">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="inline-block py-1 hover:text-brand-vivid hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  )
}
