import { useMutation } from '@tanstack/react-query'
import { openDirectChat } from '../../api.ts'
import type { Conversation } from '../../types.ts'
import ChatDialog from './ChatDialog.tsx'
import StaffPicker from './StaffPicker.tsx'

type DirectChatDialogProps = {
  onOpened: (conversation: Conversation) => void
  onClose: () => void
}

// Chọn một nhân viên để nhắn riêng.
export default function DirectChatDialog({ onOpened, onClose }: DirectChatDialogProps) {
  const open = useMutation({ mutationFn: openDirectChat, onSuccess: onOpened })

  return (
    <ChatDialog title="Nhắn tin với ai?" onClose={onClose}>
      <StaffPicker disabled={open.isPending} onPick={(contact) => open.mutate(contact.id)} />
      {open.isError && (
        <p role="alert" className="mt-3 text-red-700">
          {open.error.message}
        </p>
      )}
    </ChatDialog>
  )
}
