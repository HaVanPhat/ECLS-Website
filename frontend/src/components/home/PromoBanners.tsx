import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getCategories } from '../../api.ts'
import { useIsStaff } from '../../authStore.ts'
import { categoryUrl, findCategories } from '../../categoryDisplay.ts'

// Một banner to về đồ uống và hai banner nhỏ giới thiệu chức năng của web.
export default function PromoBanners() {
  const isStaff = useIsStaff()
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const drinks = findCategories(categoriesQuery.data ?? [], ['Đồ uống'])[0]

  const smallBanners = [
    {
      to: '/addresses',
      image: '/banners/ghim-vi-tri.jpg',
      title: 'Ghim vị trí giao trên bản đồ',
      text: 'Shipper tìm đúng nhà bạn',
    },
    {
      to: '/orders',
      image: '/banners/bang-chuyen.jpg',
      title: 'Theo dõi đơn từng bước',
      text: 'Từ xác nhận tới lúc giao',
    },
  ]

  return (
    <section className="relative z-10 mt-4 grid gap-3 md:-mt-10 md:grid-cols-3">
      <Link
        to={drinks ? categoryUrl(drinks.id) : '/products'}
        className="group relative flex min-h-56 flex-col items-start justify-center overflow-hidden rounded-2xl p-6 text-white shadow-lg md:col-span-2 md:p-9"
      >
        <BannerImage src="/banners/ca-phe.jpg" shade="from-[#1d0c04]/95 via-[#1d0c04]/60" />
        <h2 className="relative text-2xl leading-tight font-bold md:text-4xl">
          Cà phê
          <br />
          và đồ uống
        </h2>
        <p className="relative mt-2 mb-4 max-w-52 font-medium md:max-w-none">Hàng mẫu, ghi rõ nơi sản xuất.</p>
        <span className="relative rounded-full bg-white px-6 py-2 font-semibold text-[#3a1a08]">Xem đồ uống</span>
      </Link>

      <div className="grid gap-3">
        {smallBanners.map((banner) => (
          <Link
            key={banner.to}
            // Nhân viên không có đơn mua và sổ địa chỉ, nên đưa về trang sản phẩm.
            to={isStaff ? '/products' : banner.to}
            className="group relative flex min-h-28 flex-col justify-center overflow-hidden rounded-2xl p-5 text-white shadow-lg"
          >
            <BannerImage src={banner.image} shade="from-brand-navy via-brand-navy/70" />
            <h2 className="relative max-w-44 text-lg leading-snug font-bold">{banner.title}</h2>
            <p className="relative mt-1 text-sm">{banner.text}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}

type BannerImageProps = {
  src: string
  // Màu của lớp tối bên trái, để chữ dễ đọc.
  shade: string
}

// Hình nền phủ kín banner, phóng to nhẹ khi rê chuột. Thẻ chứa nó cần có class "group relative".
function BannerImage({ src, shade }: BannerImageProps) {
  return (
    <>
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full object-cover object-right transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
      <div className={`absolute inset-0 bg-linear-to-r ${shade} via-40% to-transparent to-75%`} />
    </>
  )
}
