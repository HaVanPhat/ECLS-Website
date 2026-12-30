import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon.tsx'

const benefits: { icon: IconName; text: string }[] = [
  { icon: 'cart', text: 'Giỏ hàng riêng theo tài khoản' },
  { icon: 'addressBook', text: 'Lưu sẵn địa chỉ nhận hàng' },
  { icon: 'truck', text: 'Theo dõi đơn từ lúc đặt tới lúc giao' },
]

type AuthPanelProps = {
  title: string
  children: ReactNode
}

// Khung chung của trang đăng nhập và đăng ký: hình bên trái, form bên phải.
// Điện thoại hẹp nên ẩn hình, để khách thấy form ngay.
export default function AuthPanel({ title, children }: AuthPanelProps) {
  return (
    <div className="mx-auto grid max-w-md overflow-hidden rounded-2xl bg-white shadow-sm md:max-w-4xl md:grid-cols-2">
      <div className="relative hidden min-h-120 flex-col justify-end p-8 text-white md:flex">
        <img src="/banners/kho-hang.jpg" alt="" className="absolute inset-0 size-full object-cover object-[72%_50%]" />
        <div className="absolute inset-0 bg-linear-to-t from-brand-navy via-brand-navy/70 via-35% to-transparent to-65%" />
        <p className="relative text-2xl font-bold">Mua hàng cùng ECLS</p>
        <ul className="relative mt-4 space-y-3">
          {benefits.map((benefit) => (
            <li key={benefit.icon} className="flex items-center gap-3">
              <Icon name={benefit.icon} />
              {benefit.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="p-6 md:p-8">
        <h1 className="mb-5 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </div>
  )
}
