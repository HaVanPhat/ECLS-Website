import { useState } from 'react'
import { Link } from 'react-router'
import { useCategoryProducts } from '../../useCategoryProducts.ts'
import ProductCard from '../ProductCard.tsx'

const needs = [
  {
    label: 'Làm quà tặng',
    title: 'Gói quà quê gửi người thân',
    text: 'Đồ thủ công và bánh kẹo cho dịp lễ.',
    categoryNames: ['Thủ công mỹ nghệ', 'Bánh kẹo'],
  },
  {
    label: 'Gian bếp',
    title: 'Đầy đủ cho gian bếp',
    text: 'Gia vị và nông sản khô để được lâu.',
    categoryNames: ['Gia vị', 'Nông sản khô'],
  },
  {
    label: 'Pha uống tại nhà',
    title: 'Pha một ly tại nhà',
    text: 'Chè, cà phê và mật ong.',
    categoryNames: ['Đồ uống', 'Chè', 'Mật ong'],
  },
]

// Khối "Mua theo nhu cầu": mỗi tab gom hàng từ vài danh mục.
export default function NeedProducts() {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const need = needs[selectedIndex]
  const products = useCategoryProducts(need.categoryNames, 4)

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold">Mua theo nhu cầu</h2>
      <div className="flex overflow-x-auto">
        {needs.map((item, index) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={index === selectedIndex}
            onClick={() => setSelectedIndex(index)}
            className={`cursor-pointer rounded-t-xl px-5 py-3 font-semibold whitespace-nowrap ${index === selectedIndex ? 'bg-brand-vivid text-white' : 'bg-white hover:text-brand-vivid'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 rounded-2xl rounded-tl-none bg-linear-to-br from-brand-vivid to-brand p-2 md:p-4 lg:grid-cols-[17rem_1fr]">
        <div className="relative flex min-h-64 flex-col items-start justify-end overflow-hidden rounded-xl p-5 text-white">
          <img
            src="/banners/qua-tang.jpg"
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover object-[62%_0]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#0a1a08] via-[#0a1a08]/60 to-transparent" />
          <h3 className="relative text-xl font-bold">{need.title}</h3>
          <p className="relative mt-1 mb-4">{need.text}</p>
          <Link to="/products" className="btn-primary relative px-5 py-2">
            Xem sản phẩm
          </Link>
        </div>
        <div className="grid min-h-80 grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  )
}
