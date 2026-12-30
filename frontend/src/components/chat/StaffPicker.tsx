import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { getChatContacts } from '../../api.ts'
import { useAuthStore } from '../../authStore.ts'
import { toSearchText } from '../../searchText.ts'
import type { ChatContact } from '../../types.ts'
import Avatar from '../Avatar.tsx'

type StaffPickerProps = {
  // Người đang được chọn. Bỏ trống khi bấm vào ai là mở chat với người đó luôn.
  selectedIds?: number[]
  // Người không cần hiện, ví dụ đã ở trong nhóm.
  hiddenIds?: number[]
  disabled?: boolean
  onPick: (contact: ChatContact) => void
}

const rowClass = 'flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left hover:bg-brand-light'

// Ô tìm và danh sách nhân viên, dùng khi mở chat riêng, tạo nhóm và mời thêm người.
export default function StaffPicker({ selectedIds, hiddenIds = [], disabled, onPick }: StaffPickerProps) {
  const userId = useAuthStore((state) => state.session?.user.id)
  const contactsQuery = useQuery({ queryKey: ['chat', userId, 'contacts'], queryFn: getChatContacts })
  const [keyword, setKeyword] = useState('')

  if (contactsQuery.isPending) return <p>Đang tải danh sách nhân viên...</p>
  if (contactsQuery.isError) {
    return (
      <p role="alert" className="text-red-700">
        {contactsQuery.error.message}
      </p>
    )
  }

  const contacts = contactsQuery.data.filter(
    (contact) =>
      !hiddenIds.includes(contact.id) &&
      toSearchText(`${contact.fullName} ${contact.email}`).includes(toSearchText(keyword.trim())),
  )

  return (
    <div>
      <input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        // Nằm trong form tạo nhóm, nên Enter ở đây không được gửi form.
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault()
        }}
        aria-label="Tìm nhân viên"
        placeholder="Tìm theo tên hoặc email"
        className="w-full rounded-lg border border-gray-300 px-3 py-2"
      />
      {contacts.length === 0 && <p className="mt-3 text-gray-600">Không có nhân viên nào.</p>}
      <ul className="mt-2 max-h-64 overflow-y-auto">
        {contacts.map((contact) => {
          const person = (
            <>
              <Avatar avatarUrl={contact.avatarUrl} fullName={contact.fullName} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{contact.fullName}</span>
                <span className="block truncate text-sm text-gray-600">{contact.email}</span>
              </span>
            </>
          )

          return (
            <li key={contact.id}>
              {selectedIds ? (
                <label className={rowClass}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(contact.id)}
                    disabled={disabled}
                    onChange={() => onPick(contact)}
                    className="size-4"
                  />
                  {person}
                </label>
              ) : (
                <button type="button" disabled={disabled} onClick={() => onPick(contact)} className={rowClass}>
                  {person}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
