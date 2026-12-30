import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getCategories } from '../../api.ts'
import { categoryUrl, getCategoryIcon, getShortName } from '../../categoryDisplay.ts'
import Icon from '../Icon.tsx'

// Các danh mục dạng ô có biểu tượng.
export default function CategoryGrid() {
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  if (!categoriesQuery.data?.length) return null

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold">Danh mục sản phẩm</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {categoriesQuery.data.map((category) => (
          <Link
            key={category.id}
            to={categoryUrl(category.id)}
            className="flex flex-col items-center gap-2 rounded-xl bg-white px-2 py-5 text-center font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="grid size-14 place-items-center rounded-full bg-brand-light text-brand-vivid">
              <Icon name={getCategoryIcon(category.name)} className="size-8" />
            </span>
            {getShortName(category.name)}
          </Link>
        ))}
      </div>
    </section>
  )
}
