import type { ReactNode } from 'react'
import BannerImage, { type BannerName } from './BannerImage.tsx'
import Icon, { type IconName } from './Icon.tsx'

type PageBannerProps = {
  title: string
  // Mỗi loại trang một ảnh, để khách nhìn là biết đang ở đâu.
  image: BannerName
  description?: string
  icon?: IconName
  // Nút chính của trang, nằm cạnh tiêu đề để không che ảnh bên phải.
  action?: ReactNode
}

// Dải tiêu đề màu xanh ở đầu trang, dùng chung cho trang mua hàng, quản trị và trang cá nhân.
export default function PageBanner({ title, image, description, icon, action }: PageBannerProps) {
  return (
    <div className="relative mb-4 flex min-h-32 flex-wrap content-center items-center gap-x-4 gap-y-3 overflow-hidden rounded-xl bg-linear-to-r from-brand to-brand-vivid p-5 text-white md:px-7">
      <BannerImage name={image} />
      {icon && (
        <span className="relative grid size-12 place-items-center rounded-full bg-white/15">
          <Icon name={icon} />
        </span>
      )}
      {/* Điện thoại hẹp thì chữ chiếm hết phần còn lại của hàng, nút xuống hàng riêng. */}
      <div className="relative min-w-0 flex-1 sm:flex-initial lg:max-w-[55%]">
        <h1 className="text-2xl font-bold wrap-anywhere md:text-3xl">{title}</h1>
        {description && <p className="mt-1">{description}</p>}
      </div>
      {action && <div className="relative basis-full sm:ml-3 sm:basis-auto">{action}</div>}
    </div>
  )
}
