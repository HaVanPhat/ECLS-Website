import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { getCategories, getProducts } from '../api.ts'
import { getCategoryBanner, getShortName } from '../categoryDisplay.ts'
import CategoryNav from '../components/CategoryNav.tsx'
import PageBanner from '../components/PageBanner.tsx'
import Pagination from '../components/Pagination.tsx'
import ProductCard from '../components/ProductCard.tsx'

export default function ProductListPage() {
  // Điều kiện xem nằm trên địa chỉ, nhờ vậy tải lại trang hay gửi link cho người khác vẫn đúng.
  const [searchParams] = useSearchParams()
  const categoryId = searchParams.get('categoryId') ?? ''
  const search = searchParams.get('search') ?? ''
  // Địa chỉ có thể bị gõ sai, ví dụ ?page=abc, khi đó coi như trang 1.
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1)

  // queryKey là tên của dữ liệu. Danh mục, từ khóa hoặc số trang đổi thì tự tải lại.
  const productsQuery = useQuery({
    queryKey: ['products', categoryId, search, page],
    queryFn: () => getProducts(categoryId, search, page),
  })

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const category = categoriesQuery.data?.find(({ id }) => String(id) === categoryId)
  const title = search ? `Kết quả tìm "${search}"` : category ? getShortName(category.name) : 'Tất cả sản phẩm'

  return (
    <>
      <title>{`${title} | ECLS`}</title>
      <nav aria-label="Đường dẫn" className="mb-4 text-sm text-gray-600">
        <Link to="/" className="hover:underline">
          Trang chủ
        </Link>{' '}
        / {title}
      </nav>

      {/* min-w-0 cho hàng danh mục trên điện thoại cuộn trong khung, thay vì đẩy rộng cả trang. */}
      <div className="grid items-start gap-4 lg:grid-cols-[14rem_1fr] *:min-w-0">
        <CategoryNav />
        <div>
          <PageBanner
            title={title}
            image={category ? getCategoryBanner(category.name) : 'san-pham'}
            description={productsQuery.data && `${productsQuery.data.totalItems} sản phẩm`}
          />
          {productsQuery.isPending && <p>Đang tải sản phẩm...</p>}
          {productsQuery.isError && (
            <p role="alert" className="text-red-700">
              {productsQuery.error.message}
            </p>
          )}
          {productsQuery.data?.items.length === 0 && <p>Không có sản phẩm nào phù hợp.</p>}

          {productsQuery.data && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
                {productsQuery.data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination page={productsQuery.data.page} totalPages={productsQuery.data.totalPages} />
            </>
          )}
        </div>
      </div>
    </>
  )
}
