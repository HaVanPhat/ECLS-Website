import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useLocation } from 'react-router'
import { getProfile } from '../api.ts'
import { useAuthStore, useIsAdmin, useIsStaff } from '../authStore.ts'
import AvatarForm from '../components/AvatarForm.tsx'
import Icon, { type IconName } from '../components/Icon.tsx'
import PageBanner from '../components/PageBanner.tsx'
import PasswordForm from '../components/PasswordForm.tsx'
import ProfileForm from '../components/ProfileForm.tsx'
import ProfileInfo from '../components/ProfileInfo.tsx'
import { formatDateOnly } from '../format.ts'

const cardClass = 'rounded-xl bg-white p-4 shadow-sm md:p-6'

const customerLinks: { to: string; icon: IconName; label: string }[] = [
  { to: '/orders', icon: 'orders', label: 'Đơn hàng của tôi' },
  { to: '/addresses', icon: 'addressBook', label: 'Sổ địa chỉ' },
  { to: '/cart', icon: 'cart', label: 'Giỏ hàng' },
]

type ProfilePageProps = {
  section: 'info' | 'settings'
}

// Trang cá nhân của người đang đăng nhập, vai trò nào cũng dùng được.
// Hai mục Thông tin và Cài đặt nằm trên thanh menu dưới header (MainNav).
export default function ProfilePage({ section }: ProfilePageProps) {
  const session = useAuthStore((state) => state.session)
  const isStaff = useIsStaff()
  const isAdmin = useIsAdmin()
  const { pathname } = useLocation()
  const profileQuery = useQuery({
    // Có mã tài khoản trong tên dữ liệu, để đổi tài khoản thì không thấy thông tin của người trước.
    queryKey: ['profile', session?.user.id],
    queryFn: getProfile,
    enabled: session !== null,
  })

  if (!session) return <Navigate to="/login" state={{ from: pathname }} replace />

  const profile = profileQuery.data

  return (
    <>
      <title>{section === 'info' ? 'Trang cá nhân | ECLS' : 'Cài đặt tài khoản | ECLS'}</title>
      {/* Mục Thông tin đã có dải xanh chứa ảnh và tên, nên tiêu đề chỉ để trình đọc màn hình đọc. */}
      {section === 'info' ? (
        <h1 className="sr-only">Trang cá nhân</h1>
      ) : (
        <PageBanner title="Cài đặt tài khoản" icon="settings" image="cai-dat" />
      )}

      {profileQuery.isPending && <p>Đang tải thông tin tài khoản...</p>}
      {profileQuery.isError && (
        <p role="alert" className="text-red-700">
          {profileQuery.error.message}
        </p>
      )}

      {profile && section === 'info' && (
        <ProfileInfo
          {...profile}
          role={isAdmin ? 'Admin' : isStaff ? 'Staff' : 'Customer'}
          joinedDate={formatDateOnly(profile.createdAt)}
        >
          {!isStaff && (
            <div className="mt-6 grid gap-3 border-t border-gray-200 pt-6 sm:grid-cols-3">
              {customerLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-3 rounded-xl bg-brand-light p-4 font-semibold hover:text-brand-vivid"
                >
                  <Icon name={link.icon} className="size-7 text-brand-vivid" />
                  {link.label}
                </Link>
              ))}
            </div>
          )}
        </ProfileInfo>
      )}

      {profile && section === 'settings' && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">Ảnh đại diện</h2>
              <AvatarForm profile={profile} />
            </section>
            <section className={cardClass}>
              <h2 className="mb-4 text-lg font-semibold">{profile.hasPassword ? 'Đổi mật khẩu' : 'Đặt mật khẩu'}</h2>
              <PasswordForm email={profile.email} hasPassword={profile.hasPassword} />
            </section>
          </div>
          <section className={cardClass}>
            <h2 className="mb-4 text-lg font-semibold">Thông tin cá nhân</h2>
            <ProfileForm profile={profile} />
          </section>
        </div>
      )}
    </>
  )
}
