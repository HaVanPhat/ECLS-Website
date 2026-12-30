import type { ReactNode } from 'react'
import type { IconName } from '../Icon.tsx'
import PageBanner from '../PageBanner.tsx'

type AdminPageHeaderProps = {
  title: string
  icon: IconName
  description?: string
  // Nút thêm, nằm bên phải tiêu đề.
  action?: ReactNode
  // Form thêm đang mở, nằm ngay dưới tiêu đề.
  children?: ReactNode
}

// Phần đầu dùng chung của các trang quản trị, để tiêu đề và nút thêm luôn nằm cùng một chỗ.
export default function AdminPageHeader({ title, icon, description, action, children }: AdminPageHeaderProps) {
  return (
    <>
      <PageBanner title={title} icon={icon} description={description} action={action} />
      {children && <div className="mb-4">{children}</div>}
    </>
  )
}
