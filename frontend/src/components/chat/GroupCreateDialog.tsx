import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { createChatGroup } from '../../api.ts'
import type { Conversation } from '../../types.ts'
import FormField from '../FormField.tsx'
import ChatDialog from './ChatDialog.tsx'
import StaffPicker from './StaffPicker.tsx'
import { toggleId } from './toggleId.ts'

type GroupCreateDialogProps = {
  onOpened: (conversation: Conversation) => void
  onClose: () => void
}

export default function GroupCreateDialog({ onOpened, onClose }: GroupCreateDialogProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [memberIds, setMemberIds] = useState<number[]>([])
  const create = useMutation({
    mutationFn: () => createChatGroup(name, memberIds),
    onSuccess: async (group) => {
      // Chờ danh sách có nhóm mới rồi mới mở nhóm.
      await queryClient.invalidateQueries({ queryKey: ['chat'] })
      onOpened(group)
    },
  })

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    create.mutate()
  }

  return (
    <ChatDialog title="Tạo nhóm" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FormField
          label="Tên nhóm"
          name="groupName"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          autoComplete="off"
        />
        <div>
          <p className="mb-1 font-medium">Thành viên (đã chọn {memberIds.length})</p>
          <StaffPicker
            selectedIds={memberIds}
            disabled={create.isPending}
            onPick={(contact) => setMemberIds(toggleId(memberIds, contact.id))}
          />
        </div>
        {create.isError && (
          <p role="alert" className="text-red-700">
            {create.error.message}
          </p>
        )}
        <button
          type="submit"
          disabled={name.trim() === '' || memberIds.length === 0 || create.isPending}
          className="btn-primary px-6 py-2"
        >
          {create.isPending ? 'Đang tạo...' : 'Tạo nhóm'}
        </button>
      </form>
    </ChatDialog>
  )
}
