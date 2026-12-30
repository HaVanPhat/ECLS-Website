import { Link } from 'react-router'
import Icon from '../Icon.tsx'

// Banner lớn đầu trang chủ. Máy tính: chữ nằm trên hình. Điện thoại: hình nằm dưới chữ để không che nhau.
export default function HeroBanner() {
  return (
    <section className="relative overflow-hidden bg-brand-navy text-white">
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 md:flex md:h-[500px] md:flex-col md:justify-center md:py-0 md:pb-16">
        <h1 className="text-4xl leading-tight font-bold tracking-tight md:text-[3.4rem] md:leading-[1.1]">
          Đặt hàng online,
          <br />
          nhận tận tay
        </h1>
        <p className="mt-4 max-w-md text-blue-50 md:text-lg">
          Hàng từ các cơ sở sản xuất, đóng gói và giao tới địa chỉ bạn ghim trên bản đồ.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link to="/products" className="btn-primary px-8 py-3 text-lg">
            Mua sắm ngay
          </Link>
          <span className="flex items-center gap-2 font-semibold">
            <Icon name="payment" />
            Nhận hàng rồi mới trả tiền
          </span>
        </div>
      </div>
      <img
        src="/banners/kho-hang.jpg"
        alt=""
        width={1920}
        height={560}
        className="h-60 w-full object-cover object-[72%_100%] md:absolute md:inset-0 md:h-full md:object-bottom"
      />
      {/* Lớp tối bên trái cho chữ dễ đọc, chỉ cần khi chữ nằm trên hình. */}
      <div className="absolute inset-0 hidden bg-linear-to-r from-[#04225e] via-[#04225e]/60 via-35% to-transparent to-60% md:block" />
    </section>
  )
}
