import type { ReactNode } from 'react'
import { roleLabels } from '../accountLabels.ts'
import type { AccountRole } from '../types.ts'
import Avatar from './Avatar.tsx'

type ProfileInfoProps = {
  fullName: string
  // Trang cho người khác xem thì không có email và vai trò.
  email?: string
  role?: AccountRole
  avatarUrl: string | null
  bio: string | null
  // Ngày tham gia, đã đổi sang dạng "26/12/2026".
  joinedDate: string
  // Phần thêm ở cuối, ví dụ trạng thái khóa hoặc đường dẫn tới đơn hàng.
  children?: ReactNode
}

// Mục Thông tin, dùng chung cho trang của mình, trang mở từ quản trị và trang cho người khác xem. Chỉ để xem.
export default function ProfileInfo({ fullName, email, role, avatarUrl, bio, joinedDate, children }: ProfileInfoProps) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="relative flex flex-wrap items-center gap-5 p-5 text-white md:p-7">
        <img src="/banners/ke-hang.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-r from-brand via-brand/90 to-brand/40" />
        <div className="relative rounded-full ring-4 ring-white/80">
          <Avatar avatarUrl={avatarUrl} fullName={fullName} />
        </div>
        <div className="relative min-w-0 flex-1 wrap-anywhere">
          <p className="text-2xl font-bold">{fullName}</p>
          {role && (
            <p className="mt-2 w-fit rounded-full bg-white/20 px-3 py-0.5 text-sm font-medium">{roleLabels[role]}</p>
          )}
        </div>
      </div>
      <div className="p-5 md:p-7">
        <dl className="grid gap-5 wrap-anywhere md:grid-cols-2">
          <div className="md:col-span-2">
            <dt className="text-sm text-gray-600">Giới thiệu</dt>
            {/* whitespace-pre-line giữ chỗ xuống dòng mà người dùng đã gõ. */}
            <dd className="whitespace-pre-line">{bio ?? 'Chưa có giới thiệu.'}</dd>
          </div>
          {email && (
            <div>
              <dt className="text-sm text-gray-600">Email</dt>
              <dd className="font-medium">{email}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-gray-600">Tham gia từ</dt>
            <dd className="font-medium">{joinedDate}</dd>
          </div>
        </dl>
        {children}
      </div>
    </div>
  )
}
