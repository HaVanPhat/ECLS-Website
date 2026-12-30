import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon.tsx'

type PageBannerProps = {
  title: string
  description?: string
  icon?: IconName
  // Nút chính của trang, nằm bên phải tiêu đề.
  action?: ReactNode
}

// Dải tiêu đề màu xanh ở đầu trang, dùng chung cho trang danh sách sản phẩm, quản trị và trang cá nhân.
export default function PageBanner({ title, description, icon, action }: PageBannerProps) {
  return (
    <div className="relative mb-4 flex min-h-24 flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden rounded-xl p-5 text-white md:px-7">
      <img src="/banners/ke-hang.jpg" alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-r from-brand via-brand/90 to-brand/40" />
      {icon && (
        <span className="relative grid size-12 place-items-center rounded-full bg-white/15">
          <Icon name={icon} />
        </span>
      )}
      <div className="relative min-w-0 flex-1">
        <h1 className="text-2xl font-bold wrap-anywhere md:text-3xl">{title}</h1>
        {description && <p className="mt-1">{description}</p>}
      </div>
      {/* Điện thoại hẹp thì nút xuống hàng riêng, để tiêu đề không bị ép thành từng chữ. */}
      {action && <div className="relative basis-full sm:basis-auto">{action}</div>}
    </div>
  )
}
