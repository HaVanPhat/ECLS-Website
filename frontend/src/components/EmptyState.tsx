import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon.tsx'

type EmptyStateProps = {
  icon: IconName
  text: string
  // Nút gợi ý việc nên làm tiếp, nằm dưới câu chữ.
  children: ReactNode
}

// Khung hiện khi một trang chưa có gì để xem: giỏ trống, chưa có đơn, chưa có địa chỉ.
export default function EmptyState({ icon, text, children }: EmptyStateProps) {
  return (
    <div className="rounded-xl bg-white px-4 py-12 text-center shadow-sm">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-brand-light text-brand-vivid">
        <Icon name={icon} className="size-10" />
      </span>
      <p className="mt-4 mb-5 text-lg font-semibold">{text}</p>
      {children}
    </div>
  )
}
