import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useParams } from 'react-router'
import { getOrder } from '../api.ts'
import { useAuthStore } from '../authStore.ts'
import CancelOrderForm from '../components/CancelOrderForm.tsx'
import Icon from '../components/Icon.tsx'
import OrderProgress from '../components/OrderProgress.tsx'
import PageBanner from '../components/PageBanner.tsx'
import ProductImage from '../components/ProductImage.tsx'
import { formatDateTime, formatPrice } from '../format.ts'

export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const session = useAuthStore((state) => state.session)
  const orderQuery = useQuery({
    queryKey: ['order', session?.user.id, id],
    queryFn: () => getOrder(id),
    enabled: session !== null,
  })

  if (!session) return <Navigate to="/login" state={{ from: `/orders/${id}` }} replace />

  if (orderQuery.isPending) return <p>Đang tải đơn hàng...</p>

  const backLink = (
    <Link to="/orders" className="text-brand-dark underline">
      Về danh sách đơn hàng
    </Link>
  )

  if (orderQuery.isError) {
    return (
      <>
        <p role="alert" className="mb-4 text-red-700">
          {orderQuery.error.message}
        </p>
        {backLink}
      </>
    )
  }

  const order = orderQuery.data

  return (
    <>
      <title>{`Đơn #${order.id} | ECLS`}</title>
      {backLink}
      <div className="mt-3">
        <PageBanner
          title={`Đơn #${order.id}`}
          description={`Đặt lúc ${formatDateTime(order.createdAt)}`}
          icon="orders"
          image="don-hang"
        />
      </div>
      <OrderProgress status={order.status} cancelReason={order.cancelReason} />

      <div className="mb-4 grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-xl bg-white p-4 shadow-sm md:p-6">
          <h2 className="mb-3 text-lg font-bold">Sản phẩm đã đặt</h2>
          <ul className="space-y-3">
            {order.items.map((item) => (
              <li key={item.productVariantId} className="flex items-center gap-3">
                <div className="w-16 shrink-0 text-center text-xs">
                  <ProductImage imageUrl={item.imageUrl} name={item.productName} />
                </div>
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <Link to={`/products/${item.productId}`} className="font-medium hover:underline">
                    {item.productName}
                  </Link>
                  <p className="text-sm text-gray-600">
                    {item.variantName}, {formatPrice(item.unitPrice)} x {item.quantity}
                  </p>
                </div>
                <p className="font-medium whitespace-nowrap">{formatPrice(item.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-baseline justify-between border-t border-gray-200 pt-4 font-semibold">
            <span>Tổng tiền</span>
            <span className="text-2xl font-bold text-brand-vivid">{formatPrice(order.totalAmount)}</span>
          </p>
        </section>

        <section className="space-y-4 rounded-xl bg-white p-4 wrap-anywhere shadow-sm md:p-6">
          <h2 className="text-lg font-bold">Thông tin nhận hàng</h2>
          <div className="flex gap-3">
            <Icon name="user" className="size-6 text-brand-vivid" />
            <div>
              <p className="font-medium">{order.receiverName}</p>
              <p>{order.receiverPhone}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Icon name="pin" className="size-6 text-brand-vivid" />
            <div>
              <p>{order.receiverAddress}</p>
              {order.addressDetail && <p className="text-sm text-gray-600">Ghi chú: {order.addressDetail}</p>}
            </div>
          </div>
          <div className="flex gap-3">
            <Icon name="banknote" className="size-6 text-brand-vivid" />
            <p>Tiền mặt khi nhận hàng (COD)</p>
          </div>
          {order.note && <p className="border-t border-gray-200 pt-4">Ghi chú đơn hàng: {order.note}</p>}
        </section>
      </div>

      {/* Có key để sang đơn khác thì form bắt đầu lại từ đầu. */}
      <CancelOrderForm key={order.id} orderId={order.id} canCancel={order.canCancel} />
    </>
  )
}
