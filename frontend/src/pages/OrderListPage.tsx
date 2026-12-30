import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { getOrders } from '../api.ts'
import { useAuthStore } from '../authStore.ts'
import EmptyState from '../components/EmptyState.tsx'
import Icon from '../components/Icon.tsx'
import OrderStatusBadge from '../components/OrderStatusBadge.tsx'
import PageBanner from '../components/PageBanner.tsx'
import Pagination from '../components/Pagination.tsx'
import { formatDateTime, formatOrderItem, formatPrice } from '../format.ts'

// Đơn nhiều món chỉ hiện vài món đầu cho gọn, xem đủ ở trang chi tiết.
const maxVisibleItems = 2

export default function OrderListPage() {
  const session = useAuthStore((state) => state.session)
  const [searchParams] = useSearchParams()
  // Địa chỉ có thể bị gõ sai, ví dụ ?page=abc, khi đó coi như trang 1.
  const page = Math.max(1, Math.floor(Number(searchParams.get('page'))) || 1)

  const ordersQuery = useQuery({
    // Có mã tài khoản trong tên dữ liệu, để đổi tài khoản thì không thấy đơn của người trước.
    queryKey: ['orders', session?.user.id, page],
    queryFn: () => getOrders(page),
    // Chưa đăng nhập thì không gọi API.
    enabled: session !== null,
  })

  if (!session) return <Navigate to="/login" state={{ from: '/orders' }} replace />

  return (
    <>
      <title>Đơn hàng của tôi | ECLS</title>
      <PageBanner title="Đơn hàng của tôi" icon="orders" image="don-hang" />

      {ordersQuery.isPending && <p>Đang tải đơn hàng...</p>}
      {ordersQuery.isError && (
        <p role="alert" className="text-red-700">
          {ordersQuery.error.message}
        </p>
      )}
      {ordersQuery.data?.items.length === 0 && (
        <EmptyState icon="orders" text="Không có đơn hàng nào">
          <Link to="/products" className="btn-primary px-6 py-2.5">
            Xem sản phẩm
          </Link>
        </EmptyState>
      )}

      {ordersQuery.data && (
        <>
          <ul className="space-y-3">
            {ordersQuery.data.items.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/orders/${order.id}`}
                  className="block rounded-xl bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg md:px-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                    <p>
                      <span className="font-bold">Đơn #{order.id}</span>
                      <span className="ml-3 text-sm text-gray-600">{formatDateTime(order.createdAt)}</span>
                    </p>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="flex items-center gap-4 pt-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-light text-brand-vivid">
                      <Icon name="package" />
                    </span>
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      {order.items.slice(0, maxVisibleItems).map((item) => (
                        <p key={`${item.productName} ${item.variantName}`} className="font-medium">
                          {formatOrderItem(item)}
                        </p>
                      ))}
                      {order.items.length > maxVisibleItems && (
                        <p className="text-sm text-gray-600">và {order.items.length - maxVisibleItems} món khác</p>
                      )}
                    </div>
                    <p className="text-lg font-bold whitespace-nowrap text-brand-vivid">
                      {formatPrice(order.totalAmount)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={ordersQuery.data.page} totalPages={ordersQuery.data.totalPages} />
        </>
      )}
    </>
  )
}
