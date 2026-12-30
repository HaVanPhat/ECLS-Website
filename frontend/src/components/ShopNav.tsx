import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useSearchParams } from 'react-router'
import { getCategories } from '../api.ts'
import { categoryUrl, getShortName } from '../categoryDisplay.ts'

// Thanh danh mục dưới header ở các trang mua hàng.
export default function ShopNav() {
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  // null nghĩa là không ở trang danh sách, khi đó không mục nào sáng.
  const selectedId = pathname === '/products' ? (searchParams.get('categoryId') ?? '') : null

  const items = [
    { id: '', to: '/products', label: 'Tất cả sản phẩm' },
    ...(categoriesQuery.data ?? []).map((category) => ({
      id: String(category.id),
      to: categoryUrl(category.id),
      label: getShortName(category.name),
    })),
  ]

  // Trên điện thoại, trang danh sách đã có hàng chọn danh mục riêng nên ẩn thanh này đi.
  return (
    <nav aria-label="Danh mục sản phẩm" className={`bg-white shadow-sm ${selectedId !== null ? 'hidden lg:block' : ''}`}>
      <div className="mx-auto flex max-w-6xl justify-between overflow-x-auto px-1 text-sm">
        {items.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            aria-current={item.id === selectedId ? 'page' : undefined}
            className={`px-3 py-3 font-medium whitespace-nowrap hover:text-brand-vivid ${item.id === selectedId ? 'text-brand-vivid underline decoration-2 underline-offset-8' : ''}`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
