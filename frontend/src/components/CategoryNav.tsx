import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { getCategories } from '../api.ts'
import { getCategoryIcon, getShortName } from '../categoryDisplay.ts'
import Icon, { type IconName } from './Icon.tsx'

// Cột chọn danh mục của trang danh sách. Trên điện thoại thì thành một hàng vuốt ngang.
export default function CategoryNav() {
  const [searchParams] = useSearchParams()
  const selectedId = searchParams.get('categoryId') ?? ''
  const search = searchParams.get('search')
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const options: { id: string; name: string; icon: IconName }[] = [
    { id: '', name: 'Tất cả', icon: 'grid' },
    ...(categoriesQuery.data ?? []).map(({ id, name }) => ({
      id: String(id),
      name: getShortName(name),
      icon: getCategoryIcon(name),
    })),
  ]

  // Đổi danh mục thì vẫn giữ từ khóa đang tìm, và quay về trang 1.
  function linkTo(categoryId: string) {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (categoryId) params.set('categoryId', categoryId)
    return `/products?${params}`
  }

  return (
    <nav aria-label="Lọc theo danh mục" className="flex gap-1 overflow-x-auto rounded-xl bg-white p-2 lg:flex-col">
      {options.map((option) => {
        const isSelected = selectedId === option.id
        return (
          <Link
            key={option.id}
            to={linkTo(option.id)}
            aria-current={isSelected ? 'true' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 whitespace-nowrap ${isSelected ? 'bg-blue-100 font-semibold text-brand' : 'hover:bg-brand-light'}`}
          >
            <Icon name={option.icon} className="size-6 text-brand-vivid" />
            {option.name}
          </Link>
        )
      })}
    </nav>
  )
}
