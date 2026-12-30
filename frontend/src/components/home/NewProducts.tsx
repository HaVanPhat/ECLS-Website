import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { getCategories, getProducts } from '../../api.ts'
import { getShortName } from '../../categoryDisplay.ts'
import ProductCard from '../ProductCard.tsx'

// Khối "Hàng mới lên kệ". Bấm tab thì đổi danh mục ngay tại chỗ, không rời trang chủ.
export default function NewProducts() {
  // Chuỗi rỗng nghĩa là tất cả danh mục.
  const [categoryId, setCategoryId] = useState('')
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  // API trả sản phẩm mới nhất trước, nên trang 1 chính là hàng mới.
  const productsQuery = useQuery({
    queryKey: ['products', categoryId, '', 1],
    queryFn: () => getProducts(categoryId, '', 1),
  })
  const tabs = [
    { id: '', name: 'Tất cả' },
    ...(categoriesQuery.data ?? []).map(({ id, name }) => ({ id: String(id), name: getShortName(name) })),
  ]

  return (
    <section className="mt-10 overflow-hidden rounded-2xl bg-brand-navy p-2 md:p-4">
      <div className="relative -mx-2 -mt-2 grid h-20 place-items-center overflow-hidden md:-mx-4 md:-mt-4 md:h-24">
        <img src="/banners/ke-hang.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-brand/85" />
        <h2 className="relative text-2xl font-bold text-white md:text-4xl">Hàng mới lên kệ</h2>
      </div>

      <div className="overflow-hidden rounded-xl bg-brand-light">
        <div className="flex overflow-x-auto bg-white">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={tab.id === categoryId}
              onClick={() => setCategoryId(tab.id)}
              className={`cursor-pointer border-b-3 px-5 py-3 font-semibold whitespace-nowrap ${tab.id === categoryId ? 'border-accent bg-red-50 text-accent' : 'border-transparent hover:text-brand-vivid'}`}
            >
              {tab.name}
            </button>
          ))}
        </div>

        {/* min-h giữ chiều cao, để đổi tab không làm cả trang nhảy lên xuống. */}
        <div className="min-h-80 p-2 md:p-3">
          {productsQuery.isPending && <p className="p-4">Đang tải sản phẩm...</p>}
          {productsQuery.isError && (
            <p role="alert" className="p-4 text-red-700">
              {productsQuery.error.message}
            </p>
          )}
          {productsQuery.data?.items.length === 0 && <p className="p-4">Danh mục này chưa có sản phẩm.</p>}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:grid-cols-6">
            {productsQuery.data?.items.slice(0, 6).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>

        <Link
          to={categoryId ? `/products?categoryId=${categoryId}` : '/products'}
          className="block pb-4 text-center font-semibold text-brand-vivid hover:underline"
        >
          Xem tất cả
        </Link>
      </div>
    </section>
  )
}
