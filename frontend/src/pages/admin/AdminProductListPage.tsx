import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { getAdminProducts, getCategories } from '../../api.ts'
import AdminFilter from '../../components/admin/AdminFilter.tsx'
import AdminPageHeader from '../../components/admin/AdminPageHeader.tsx'
import PriceRangeFilter from '../../components/admin/PriceRangeFilter.tsx'
import ProductRow from '../../components/admin/ProductRow.tsx'
import Pagination from '../../components/Pagination.tsx'

export default function AdminProductListPage() {
  // Câu báo sau khi làm xong một việc. Có sẵn khi vừa lưu hoặc xóa ở trang sửa sản phẩm rồi được chuyển về đây.
  const [notice, setNotice] = useState<string | undefined>(useLocation().state?.notice)
  const [searchParams] = useSearchParams()
  const filter = {
    categoryId: searchParams.get('categoryId') ?? '',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    stock: searchParams.get('stock') ?? '',
    // Mới mở trang thì chỉ xem hàng đang bán.
    isHidden: searchParams.get('isHidden') ?? 'false',
    search: searchParams.get('search') ?? '',
  }
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1)

  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const productsQuery = useQuery({
    queryKey: ['admin-products', filter, page],
    queryFn: () => getAdminProducts(filter, page),
  })

  return (
    <>
      <title>Quản lý sản phẩm | ECLS</title>
      <AdminPageHeader
        title="Sản phẩm"
        icon="package"
        image="san-pham"
        action={
          <Link to="/admin/products/new" className="btn-light inline-block px-6 py-2.5">
            Thêm sản phẩm
          </Link>
        }
      />
      {notice && (
        <p role="status" className="mb-4 wrap-anywhere">
          {notice}
        </p>
      )}
      <AdminFilter
        selects={[
          {
            name: 'categoryId',
            label: 'Lọc theo danh mục',
            allLabel: 'Mọi danh mục',
            options: (categoriesQuery.data ?? []).map((category) => ({
              value: String(category.id),
              label: category.name,
            })),
          },
          {
            name: 'stock',
            label: 'Lọc theo tồn kho',
            allLabel: 'Mọi tồn kho',
            options: [
              { value: 'InStock', label: 'Còn hàng' },
              { value: 'OutOfStock', label: 'Hết hàng' },
            ],
          },
          {
            name: 'isHidden',
            label: 'Lọc theo hiển thị',
            // Lựa chọn đầu là mặc định khi trên địa chỉ chưa có gì.
            allLabel: 'Đang bán',
            options: [
              { value: 'true', label: 'Đang ẩn' },
              { value: 'all', label: 'Đang bán và đang ẩn' },
            ],
          },
        ]}
        searchLabel="Tìm theo tên sản phẩm"
      />
      <PriceRangeFilter minPrice={filter.minPrice} maxPrice={filter.maxPrice} />

      {productsQuery.isPending && <p>Đang tải sản phẩm...</p>}
      {productsQuery.isError && (
        <p role="alert" className="text-red-700">
          {productsQuery.error.message}
        </p>
      )}
      {productsQuery.data?.items.length === 0 && <p>Không có sản phẩm nào phù hợp.</p>}

      {productsQuery.data && productsQuery.data.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left">
              <thead className="border-b border-blue-100 bg-blue-50 text-sm text-brand-dark whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3">Ảnh</th>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3 text-right">Giá</th>
                  <th className="px-4 py-3 text-right">Tồn kho</th>
                  <th className="px-4 py-3">Hiển thị</th>
                  <th className="px-4 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {productsQuery.data.items.map((product) => (
                  <ProductRow key={product.id} product={product} onDone={setNotice} />
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={productsQuery.data.page} totalPages={productsQuery.data.totalPages} />
        </>
      )}
    </>
  )
}
