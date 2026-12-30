import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { getAddresses } from '../api.ts'
import { useAuthStore } from '../authStore.ts'
import AddressForm from '../components/AddressForm.tsx'
import AddressItem from '../components/AddressItem.tsx'
import EmptyState from '../components/EmptyState.tsx'
import PageBanner from '../components/PageBanner.tsx'

export default function AddressListPage() {
  const session = useAuthStore((state) => state.session)
  // Mỗi lúc chỉ mở một form: 'new' là thêm mới, số là mã địa chỉ đang sửa, null là không mở.
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  const addressesQuery = useQuery({
    // Có mã tài khoản trong tên dữ liệu, để đổi tài khoản thì không thấy sổ của người trước.
    queryKey: ['addresses', session?.user.id],
    queryFn: getAddresses,
    enabled: session !== null,
  })

  if (!session) return <Navigate to="/login" state={{ from: '/addresses' }} replace />

  const closeForm = () => setEditing(null)
  const addButton = (
    <button type="button" onClick={() => setEditing('new')} className="btn-light px-5 py-2.5">
      Thêm địa chỉ mới
    </button>
  )

  return (
    <>
      <title>Địa chỉ của tôi | ECLS</title>
      <PageBanner
        title="Địa chỉ của tôi"
        icon="addressBook"
        image="dia-chi"
        // Sổ trống thì nút nằm ở khung bên dưới, đang mở form thêm thì không cần nút nữa.
        action={addressesQuery.data?.length && editing !== 'new' ? addButton : undefined}
      />

      {addressesQuery.isPending && <p>Đang tải sổ địa chỉ...</p>}
      {addressesQuery.isError && (
        <p role="alert" className="text-red-700">
          {addressesQuery.error.message}
        </p>
      )}

      {addressesQuery.data && (
        <div className="space-y-3">
          {editing === 'new' && <AddressForm onClose={closeForm} />}

          {addressesQuery.data.length === 0 && editing !== 'new' && (
            <EmptyState icon="addressBook" text="Lưu sẵn địa chỉ để lần sau đặt hàng không phải nhập lại">
              <button type="button" onClick={() => setEditing('new')} className="btn-primary px-6 py-2.5">
                Thêm địa chỉ mới
              </button>
            </EmptyState>
          )}

          <ul className="grid gap-3 md:grid-cols-2">
            {addressesQuery.data.map((address) =>
              editing === address.id ? (
                <li key={address.id} className="md:col-span-2">
                  <AddressForm address={address} onClose={closeForm} />
                </li>
              ) : (
                <AddressItem key={address.id} address={address} onEdit={() => setEditing(address.id)} />
              ),
            )}
          </ul>
        </div>
      )}
    </>
  )
}
