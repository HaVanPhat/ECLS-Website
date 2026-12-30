import { useCategoryProducts } from '../../useCategoryProducts.ts'
import ProductCard from '../ProductCard.tsx'

const categoryNames = ['Bánh kẹo', 'Gia vị', 'Đồ uống']

// Khối gom hàng ăn uống từ ba danh mục. Chưa có sản phẩm nào thì ẩn cả khối.
export default function PantryProducts() {
  const products = useCategoryProducts(categoryNames, 6)
  if (products.length === 0) return null

  return (
    <section className="relative mt-14 rounded-2xl bg-linear-to-b from-brand to-brand-navy p-2 pt-12 md:p-4 md:pt-12">
      <h2 className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-t-lg rounded-b-3xl bg-accent px-8 py-2.5 text-lg font-bold whitespace-nowrap text-white">
        Quà vặt, gia vị, đồ uống
      </h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:grid-cols-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
