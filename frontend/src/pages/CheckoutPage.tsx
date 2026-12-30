import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { Link, Navigate, useSearchParams } from 'react-router'
import { createAddress, createOrder, getAddresses } from '../api.ts'
import { useAuthStore } from '../authStore.ts'
import { type CartItem, useCartItems, useCartStore, useOrderLines } from '../cartStore.ts'
import EmptyCart from '../components/EmptyCart.tsx'
import FormField from '../components/FormField.tsx'
import Icon from '../components/Icon.tsx'
import OrderSummary from '../components/OrderSummary.tsx'
import PageBanner from '../components/PageBanner.tsx'
import ReceiverFields from '../components/ReceiverFields.tsx'
import { formatPrice } from '../format.ts'
import type { OrderDetail, SaveAddressRequest } from '../types.ts'

type CheckoutForm = SaveAddressRequest & {
  note: string
  saveAddress: boolean
}

// "Mua ngay" ghi món cần mua lên địa chỉ, ví dụ /checkout?productId=3&variantId=5&quantity=2.
// Nhờ vậy đăng nhập xong hoặc tải lại trang vẫn còn món đó. Thiếu hoặc sai số thì trả về null.
function readBuyNowItem(searchParams: URLSearchParams): CartItem | null {
  const [productId, variantId, quantity] = ['productId', 'variantId', 'quantity'].map((name) =>
    Number(searchParams.get(name)),
  )
  const isValid = [productId, variantId, quantity].every((value) => Number.isInteger(value) && value > 0)
  return isValid ? { productId, variantId, quantity } : null
}

export default function CheckoutPage() {
  const [searchParams] = useSearchParams()
  const buyNowItem = readBuyNowItem(searchParams)
  const cartItems = useCartItems()
  const session = useAuthStore((state) => state.session)
  const clearCart = useCartStore((state) => state.clear)
  const { lines, isPending, error, hasProblem, total } = useOrderLines(buyNowItem ? [buyNowItem] : cartItems)
  const queryClient = useQueryClient()
  // null nghĩa là chưa đặt xong.
  const [createdOrder, setCreatedOrder] = useState<OrderDetail | null>(null)
  // Đơn đã đặt được nhưng địa chỉ mới chưa lưu được vào sổ.
  const [addressNotSaved, setAddressNotSaved] = useState(false)
  // null nghĩa là khách chưa bấm chọn, khi đó dùng địa chỉ mặc định. 'new' là nhập địa chỉ khác.
  const [pickedId, setPickedId] = useState<number | 'new' | null>(null)
  const isCustomer = session?.user.roles.includes('Customer') ?? false
  const addressesQuery = useQuery({
    queryKey: ['addresses', session?.user.id],
    queryFn: getAddresses,
    enabled: isCustomer,
  })
  const addresses = addressesQuery.data ?? []
  // Không có địa chỉ nào được chọn thì hiện các ô để nhập.
  const selectedAddress = addresses.find((a) => (pickedId === null ? a.isDefault : a.id === pickedId))

  const form = useForm<CheckoutForm>({
    // Điền sẵn tên tài khoản, khách vẫn sửa được khi đặt cho người khác.
    defaultValues: {
      receiverName: session?.user.fullName,
      receiverAddress: '',
      addressDetail: '',
      latitude: null,
      longitude: null,
      saveAddress: true,
    },
  })
  const {
    register: field,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = form

  async function onSubmit({ note, saveAddress, ...newAddress }: CheckoutForm) {
    const { receiverName, receiverPhone, receiverAddress, addressDetail, latitude, longitude } =
      selectedAddress ?? newAddress
    const receiver = { receiverName, receiverPhone, receiverAddress, addressDetail, latitude, longitude }

    try {
      const items = lines.map((line) => ({ productVariantId: line.variantId, quantity: line.quantity }))
      const order = await createOrder({ ...receiver, note, items })
      // Lưu địa chỉ sau khi có đơn, để đặt hỏng rồi bấm lại không lưu trùng.
      // Lưu hỏng thì chỉ nhắc nhẹ, vì đơn đã đặt xong.
      if (!selectedAddress && saveAddress) {
        await createAddress(receiver).catch(() => setAddressNotSaved(true))
        queryClient.invalidateQueries({ queryKey: ['addresses'] })
      }
      setCreatedOrder(order)
      // Mua ngay không đụng tới giỏ, nên các món trong giỏ vẫn giữ nguyên.
      if (!buyNowItem) clearCart()
    } catch (error) {
      setError('root', { message: (error as Error).message })
      // Có thể vừa có người mua mất hàng, nên tải lại giá và tồn kho.
      queryClient.invalidateQueries({ queryKey: ['product'] })
    }
  }

  // Phải xét trước giỏ trống, vì đặt xong thì giỏ đã được xóa.
  if (createdOrder) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
        <title>Đặt hàng thành công | ECLS</title>
        <Icon name="success" className="mx-auto mb-3 size-16 text-green-600" />
        <h1 className="mb-4 text-2xl font-bold">Đặt hàng thành công</h1>
        <p>
          Mã đơn của bạn là <strong>#{createdOrder.id}</strong>.
        </p>
        <p className="mb-4">Số tiền trả khi nhận hàng: {formatPrice(createdOrder.totalAmount)}</p>
        {addressNotSaved && (
          <p className="mb-4">Địa chỉ chưa lưu được vào sổ. Bạn có thể thêm lại ở trang Địa chỉ.</p>
        )}
        <Link
          to={`/orders/${createdOrder.id}`}
          className="btn-primary mb-4 px-6 py-2.5"
        >
          Xem đơn hàng
        </Link>
        <p>
          <Link to="/products" className="text-brand-dark underline">
            Tiếp tục xem sản phẩm
          </Link>
        </p>
      </div>
    )
  }

  // Giỏ nằm trong localStorage nên vẫn còn sau khi đăng nhập.
  if (!session) return <Navigate to="/login" state={{ from: `/checkout?${searchParams}` }} replace />

  // Chỉ để báo sớm cho dễ hiểu. Backend vẫn tự chặn tài khoản không phải khách.
  if (!isCustomer) {
    return <p>Tài khoản nhân viên không đặt hàng được. Hãy đăng nhập bằng tài khoản khách hàng.</p>
  }

  if (lines.length === 0) {
    return <EmptyCart />
  }

  if (isPending || addressesQuery.isPending) return <p>Đang tải giỏ hàng và địa chỉ...</p>

  if (error) {
    return (
      <p role="alert" className="text-red-700">
        {error.message}
      </p>
    )
  }

  return (
    <>
      <title>Đặt hàng | ECLS</title>
      <PageBanner title="Đặt hàng" icon="orders" image="dat-hang" />

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <FormProvider {...form}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4 rounded-xl bg-white p-4 shadow-sm md:p-6"
          >
            <h2 className="text-lg font-bold">Thông tin nhận hàng</h2>
            {addresses.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="mb-1 font-medium">Giao tới</legend>
                {addresses.map((address) => (
                  <label
                    key={address.id}
                    className="flex cursor-pointer gap-3 rounded-lg border border-gray-300 p-3 has-checked:border-brand has-checked:bg-brand-light"
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddress?.id === address.id}
                      onChange={() => setPickedId(address.id)}
                    />
                    <span className="min-w-0 break-words">
                      <span className="font-medium">
                        {address.receiverName}, {address.receiverPhone}
                      </span>
                      {address.isDefault && <span className="text-sm text-brand-dark"> (mặc định)</span>}
                      <br />
                      {address.receiverAddress}
                      {address.addressDetail && (
                        <span className="block text-sm text-gray-600">Ghi chú: {address.addressDetail}</span>
                      )}
                    </span>
                  </label>
                ))}
                <label className="flex cursor-pointer gap-3 rounded-lg border border-gray-300 p-3 has-checked:border-brand has-checked:bg-brand-light">
                  <input
                    type="radio"
                    name="address"
                    checked={!selectedAddress}
                    onChange={() => setPickedId('new')}
                  />
                  <span>Giao tới địa chỉ khác</span>
                </label>
              </fieldset>
            )}

            {addressesQuery.isError && (
              <p className="text-red-700">Không tải được sổ địa chỉ. Bạn vẫn nhập địa chỉ bên dưới để đặt hàng được.</p>
            )}

            {!selectedAddress && (
              <>
                <ReceiverFields />
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" {...field('saveAddress')} />
                  Lưu vào sổ địa chỉ
                </label>
              </>
            )}

            <FormField
              label="Ghi chú đơn hàng (không bắt buộc)"
              error={errors.note?.message}
              {...field('note', { maxLength: { value: 500, message: 'Ghi chú tối đa 500 ký tự.' } })}
            />

            <h2 className="pt-2 text-lg font-bold">Thanh toán</h2>
            <p className="flex items-center gap-3 rounded-lg border border-brand bg-brand-light p-3">
              <Icon name="banknote" className="size-7 text-brand-vivid" />
              Tiền mặt khi nhận hàng (COD)
            </p>

            {errors.root && (
              <p role="alert" className="text-red-700">
                {errors.root.message}
              </p>
            )}

            <button
              type="submit"
              // Khóa nút trong lúc gửi, để bấm hai lần không thành hai đơn.
              disabled={isSubmitting || hasProblem}
              className="btn-primary w-full px-6 py-3"
            >
              {isSubmitting ? 'Đang đặt hàng...' : 'Đặt hàng'}
            </button>
          </form>
        </FormProvider>

        <OrderSummary
          lines={lines}
          total={total}
          hasProblem={hasProblem}
          editUrl={buyNowItem ? `/products/${buyNowItem.productId}` : '/cart'}
          editText={buyNowItem ? 'Quay lại sản phẩm' : 'Sửa giỏ hàng'}
        />
      </div>
    </>
  )
}
