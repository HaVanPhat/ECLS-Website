import { Link } from 'react-router'
import { useIsStaff } from '../authStore.ts'
import { useCartLines, useCartStore } from '../cartStore.ts'
import EmptyCart from '../components/EmptyCart.tsx'
import PageBanner from '../components/PageBanner.tsx'
import ProductImage from '../components/ProductImage.tsx'
import QuantityInput from '../components/QuantityInput.tsx'
import { formatPrice } from '../format.ts'

export default function CartPage() {
  const isStaff = useIsStaff()
  const { lines, isPending, error, hasProblem, total } = useCartLines()
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeItem = useCartStore((state) => state.removeItem)

  if (isStaff) return <p>Tài khoản nhân viên không có giỏ hàng. Hãy đăng nhập bằng tài khoản khách hàng.</p>

  return (
    <>
      <title>Giỏ hàng | ECLS</title>
      <PageBanner title="Giỏ hàng" icon="cart" image="gio-hang" />

      {lines.length === 0 && <EmptyCart />}
      {isPending && <p>Đang tải giỏ hàng...</p>}
      {error && (
        <p role="alert" className="text-red-700">
          {error.message}
        </p>
      )}

      {lines.length > 0 && !isPending && !error && (
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_20rem]">
          <ul className="space-y-3">
            {lines.map((line) => (
              <li key={line.variantId} className="flex gap-4 rounded-xl bg-white p-3 shadow-sm">
                <div className="w-24 shrink-0 text-center text-sm md:w-32">
                  <ProductImage imageUrl={line.product?.imageUrl ?? null} name={line.product?.name ?? ''} />
                </div>

                <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
                  <div>
                    {line.product ? (
                      <Link to={`/products/${line.productId}`} className="font-semibold hover:underline">
                        {line.product.name}
                      </Link>
                    ) : (
                      <p className="font-semibold">Sản phẩm không còn trên trang</p>
                    )}
                    {line.variant && (
                      <p className="text-sm text-gray-600">
                        {line.variant.name}, {formatPrice(line.variant.price)} / {line.product?.unit}
                      </p>
                    )}
                    {line.problem && <p className="mt-1 font-medium text-red-700">{line.problem}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {line.variant && line.variant.stockQuantity > 0 && (
                      <>
                        <QuantityInput
                          quantity={line.quantity}
                          max={line.variant.stockQuantity}
                          onChange={(quantity) => setQuantity(line.variantId, quantity)}
                        />
                        <p className="text-right md:min-w-24 font-medium">
                          {formatPrice(line.variant.price * line.quantity)}
                        </p>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(line.variantId)}
                      className="cursor-pointer text-red-700 underline"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <section className="rounded-xl bg-white p-5 shadow-sm lg:sticky lg:top-4">
            <h2 className="mb-3 text-lg font-bold">Tóm tắt đơn hàng</h2>
            {hasProblem ? (
              <p className="text-red-700">Hãy sửa hoặc xóa các món đang báo đỏ để đặt hàng.</p>
            ) : (
              <>
                <p className="flex items-baseline justify-between">
                  Tổng tiền
                  <span className="text-2xl font-bold text-brand-vivid">{formatPrice(total)}</span>
                </p>
                <Link to="/checkout" className="btn-primary mt-4 w-full px-6 py-3">
                  Đặt hàng
                </Link>
              </>
            )}
            <Link to="/products" className="btn-secondary mt-3 w-full px-6 py-2.5">
              Mua thêm
            </Link>
          </section>
        </div>
      )}
    </>
  )
}
