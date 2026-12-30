import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { deleteAddress, setDefaultAddress } from '../api.ts'
import type { Address } from '../types.ts'
import Icon from './Icon.tsx'

type AddressItemProps = {
  address: Address
  onEdit: () => void
}

const buttonClass = 'btn-secondary px-4 py-2'

export default function AddressItem({ address, onEdit }: AddressItemProps) {
  const queryClient = useQueryClient()
  // Bấm "Xóa" thì hỏi lại một lần, tránh bấm nhầm.
  const [isConfirming, setIsConfirming] = useState(false)

  // Làm xong hay bị lỗi cũng tải lại sổ, vì sổ có thể vừa được sửa ở cửa sổ khác.
  const reload = () => queryClient.invalidateQueries({ queryKey: ['addresses'] })
  const setDefault = useMutation({ mutationFn: () => setDefaultAddress(address.id), onSettled: reload })
  const remove = useMutation({ mutationFn: () => deleteAddress(address.id), onSettled: reload })

  const isBusy = setDefault.isPending || remove.isPending
  const error = setDefault.error ?? remove.error

  return (
    // flex-col và mt-auto bên dưới giữ hàng nút của hai thẻ cạnh nhau thẳng hàng.
    <li
      className={`flex flex-col rounded-xl border bg-white p-4 shadow-sm md:p-5 ${address.isDefault ? 'border-brand-vivid' : 'border-transparent'}`}
    >
      <p className="font-semibold wrap-anywhere">
        {address.receiverName}
        {address.isDefault && (
          <span className="ml-2 rounded-full bg-brand-light px-3 py-1 text-sm font-medium text-brand-dark">
            Mặc định
          </span>
        )}
      </p>
      <p className="text-gray-600">{address.receiverPhone}</p>
      <div className="mt-2 flex gap-2">
        <Icon name="pin" className="size-6 text-brand-vivid" />
        <div className="min-w-0 wrap-anywhere">
          <p>{address.receiverAddress}</p>
          {address.addressDetail && <p className="text-sm text-gray-600">Ghi chú: {address.addressDetail}</p>}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error.message}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-sm">
        {isConfirming ? (
          <>
            <span>Xóa địa chỉ này?</span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => remove.mutate()}
              className="btn-danger px-3 py-2"
            >
              Xác nhận xóa
            </button>
            <button type="button" disabled={isBusy} onClick={() => setIsConfirming(false)} className={buttonClass}>
              Không xóa
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={isBusy} onClick={onEdit} className={buttonClass}>
              Sửa
            </button>
            <button type="button" disabled={isBusy} onClick={() => setIsConfirming(true)} className={buttonClass}>
              Xóa
            </button>
            {!address.isDefault && (
              <button type="button" disabled={isBusy} onClick={() => setDefault.mutate()} className={buttonClass}>
                Đặt làm mặc định
              </button>
            )}
          </>
        )}
      </div>
    </li>
  )
}
