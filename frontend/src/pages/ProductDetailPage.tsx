import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getProduct } from '../api.ts'
import { useIsStaff } from '../authStore.ts'
import { useCartItems, useCartStore } from '../cartStore.ts'
import { categoryUrl, getShortName } from '../categoryDisplay.ts'
import Icon, { type IconName } from '../components/Icon.tsx'
import ProductImage from '../components/ProductImage.tsx'
import QuantityInput from '../components/QuantityInput.tsx'
import RelatedProducts from '../components/RelatedProducts.tsx'
import { formatPrice } from '../format.ts'

const promises: { icon: IconName; text: string }[] = [
  { icon: 'banknote', text: 'Trả tiền mặt khi nhận hàng' },
  { icon: 'pin', text: 'Ghim vị trí giao trên bản đồ' },
  { icon: 'truck', text: 'Theo dõi đơn từng bước' },
]

export default function ProductDetailPage() {
  // Lấy phần :id trên địa chỉ, ví dụ /products/3 thì id là "3".
  const { id = '' } = useParams()
  // key đổi thì React làm lại từ đầu, nên sang sản phẩm khác không còn số lượng của sản phẩm cũ.
  return <ProductDetail key={id} id={id} />
}

function ProductDetail({ id }: { id: string }) {
  // null nghĩa là khách chưa bấm chọn phân loại nào.
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [justAdded, setJustAdded] = useState(false)
  const navigate = useNavigate()
  const isStaff = useIsStaff()
  const cartItems = useCartItems()
  const addItem = useCartStore((state) => state.addItem)
  const productQuery = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id) })

  if (productQuery.isPending) return <p>Đang tải sản phẩm...</p>

  if (productQuery.isError) {
    return (
      <>
        <p role="alert" className="mb-4 text-red-700">
          {productQuery.error.message}
        </p>
        <Link to="/products" className="text-brand-dark underline">
          Về trang sản phẩm
        </Link>
      </>
    )
  }

  const product = productQuery.data
  // Khách chưa chọn thì chọn sẵn phân loại đầu tiên còn hàng.
  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) ??
    product.variants.find((variant) => variant.stockQuantity > 0) ??
    product.variants[0]
  const inStock = selectedVariant.stockQuantity > 0
  const quantityInCart = cartItems.find((item) => item.variantId === selectedVariant.id)?.quantity ?? 0
  // Trừ phần đã nằm trong giỏ, để khách không thêm quá số hàng còn lại.
  const canAddToCart = quantity + quantityInCart <= selectedVariant.stockQuantity

  function selectVariant(variantId: number) {
    setSelectedVariantId(variantId)
    setQuantity(1)
    setJustAdded(false)
  }

  function addToCart() {
    addItem({ productId: product.id, variantId: selectedVariant.id, quantity })
    setQuantity(1)
    setJustAdded(true)
  }

  // Chỉ đặt món này, không lấy các món đang có trong giỏ.
  function buyNow() {
    navigate(`/checkout?productId=${product.id}&variantId=${selectedVariant.id}&quantity=${quantity}`)
  }

  return (
    <>
      <title>{`${product.name} | ECLS`}</title>
      <nav aria-label="Vị trí trang" className="mb-3 flex flex-wrap gap-x-2 text-sm text-gray-600">
        <Link to="/" className="hover:text-brand-vivid">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={categoryUrl(product.categoryId)} className="hover:text-brand-vivid">
          {getShortName(product.categoryName)}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-gray-900">{product.name}</span>
      </nav>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow-sm md:p-6">
          <ProductImage imageUrl={product.imageUrl} name={product.name} />
        </div>

        <div className="rounded-xl bg-white p-4 shadow-sm md:p-6">
          <h1 className="text-2xl font-bold wrap-anywhere">{product.name}</h1>
          <p className="mt-2 flex items-center gap-2 text-gray-600">
            <Icon name="store" className="size-5 text-brand-vivid" />
            {product.producerName}
          </p>

          <p className="mt-4 rounded-lg bg-brand-light px-4 py-3 text-3xl font-bold text-brand-vivid">
            {formatPrice(selectedVariant.price)}
            <span className="text-base font-normal text-gray-600"> / {product.unit}</span>
          </p>

          <h2 className="mt-5 mb-2 font-semibold">Phân loại</h2>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => {
              const isSelected = variant.id === selectedVariant.id
              return (
                <button
                  key={variant.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectVariant(variant.id)}
                  className={`cursor-pointer rounded-lg border px-4 py-2 ${isSelected ? 'border-brand-vivid bg-brand-light font-semibold text-brand' : 'border-gray-300 hover:border-brand-vivid'}`}
                >
                  {variant.name}
                </button>
              )
            })}
          </div>

          {isStaff && <p className="mt-5 text-gray-700">Tài khoản nhân viên không đặt hàng được.</p>}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            {inStock && !isStaff && (
              <>
                <span className="font-semibold">Số lượng</span>
                <QuantityInput quantity={quantity} max={selectedVariant.stockQuantity} onChange={setQuantity} />
              </>
            )}
            <span className={inStock ? 'text-gray-600' : 'font-semibold text-red-700'}>
              {inStock ? `Còn ${selectedVariant.stockQuantity} ${product.unit}` : 'Hết hàng'}
            </span>
          </div>

          {inStock && !isStaff && (
            <>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={buyNow} className="btn-primary px-6 py-3">
                  Mua ngay
                </button>
                <button
                  type="button"
                  disabled={!canAddToCart}
                  onClick={addToCart}
                  className="btn-secondary border-brand-vivid px-6 py-3 text-brand-vivid"
                >
                  Thêm vào giỏ
                </button>
              </div>
              {/* role="status" để trình đọc màn hình đọc câu báo này khi nó hiện ra. */}
              <p role="status" className="mt-3">
                {justAdded && (
                  <>
                    Đã thêm vào giỏ.{' '}
                    <Link to="/cart" className="text-brand-dark underline">
                      Xem giỏ hàng
                    </Link>
                  </>
                )}
                {!canAddToCart && !justAdded && `Giỏ hàng đã có ${quantityInCart}, thêm nữa sẽ quá số còn lại.`}
              </p>
            </>
          )}

          <ul className="mt-5 space-y-2 border-t border-gray-200 pt-5">
            {promises.map((promise) => (
              <li key={promise.icon} className="flex items-center gap-3">
                <Icon name={promise.icon} className="size-6 text-brand-vivid" />
                {promise.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {product.description && (
        <section className="mt-4 rounded-xl bg-white p-4 shadow-sm md:p-6">
          <h2 className="mb-2 text-xl font-bold">Mô tả sản phẩm</h2>
          {/* whitespace-pre-line giữ lại chỗ xuống dòng mà nhân viên đã nhập. */}
          <p className="whitespace-pre-line text-gray-700">{product.description}</p>
        </section>
      )}

      <RelatedProducts categoryId={product.categoryId} currentId={product.id} />
    </>
  )
}
