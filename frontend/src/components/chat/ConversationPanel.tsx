import { useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Conversation } from '../../types.ts'
import Icon from '../Icon.tsx'
import ConversationIcon from './ConversationIcon.tsx'
import GroupInfoDialog from './GroupInfoDialog.tsx'
import MessageForm from './MessageForm.tsx'
import MessageList from './MessageList.tsx'

type ConversationPanelProps = {
  conversation: Conversation
  userId: number
}

// Cuộc trò chuyện đang mở: tên ở trên, tin nhắn ở giữa, ô nhập ở dưới.
export default function ConversationPanel({ conversation, userId }: ConversationPanelProps) {
  const [isInfoOpen, setIsInfoOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  return (
    <>
      <header className="flex items-center gap-3 border-b border-gray-200 p-3">
        {/* Điện thoại chỉ đủ chỗ cho một bên, nên cần nút quay lại danh sách. */}
        <Link
          to="/admin/chat"
          preventScrollReset
          aria-label="Về danh sách chat"
          className="grid size-10 place-items-center rounded-full hover:bg-gray-100 md:hidden"
        >
          <Icon name="back" />
        </Link>
        <ConversationIcon conversation={conversation} />
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{conversation.name}</h2>
        {conversation.type === 'Group' && (
          <button type="button" onClick={() => setIsInfoOpen(true)} className="btn-secondary px-4 py-2 text-sm">
            Thành viên
          </button>
        )}
      </header>

      <MessageList ref={listRef} conversation={conversation} userId={userId} />

      {conversation.canSend ? (
        // Vừa gửi xong thì về dưới cùng để thấy tin của mình. Khung bị đảo chiều nên 0 là dưới cùng.
        <MessageForm conversationId={conversation.id} onSent={() => listRef.current?.scrollTo({ top: 0 })} />
      ) : (
        <p className="border-t border-gray-200 p-4 text-center text-gray-600">
          {conversation.type === 'Announcement'
            ? 'Chỉ quản trị viên gửi được tin vào kênh này.'
            : 'Người này đang bị khóa hoặc không còn là nhân viên nên không nhận được tin.'}
        </p>
      )}

      {isInfoOpen && <GroupInfoDialog group={conversation} userId={userId} onClose={() => setIsInfoOpen(false)} />}
    </>
  )
}
