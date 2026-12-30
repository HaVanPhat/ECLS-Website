import { NavLink } from 'react-router'
import { formatDateOnly, formatTime } from '../../format.ts'
import type { Conversation } from '../../types.ts'
import ConversationIcon from './ConversationIcon.tsx'

type ConversationListProps = {
  conversations: Conversation[]
  userId: number
}

// Tin hôm nay thì hiện giờ, tin cũ hơn thì hiện ngày.
function formatSentAt(sentAt: string) {
  const date = formatDateOnly(sentAt)
  return date === formatDateOnly(new Date().toISOString()) ? formatTime(sentAt) : date
}

// Dòng xem trước, ví dụ "Bạn: Đã gửi hàng". Chat riêng thì không cần ghi tên người kia.
function getPreview({ type, lastMessage }: Conversation, userId: number) {
  if (!lastMessage) return 'Chưa có tin nhắn'
  if (lastMessage.senderId === userId) return `Bạn: ${lastMessage.content}`
  return type === 'Direct' ? lastMessage.content : `${lastMessage.senderName}: ${lastMessage.content}`
}

export default function ConversationList({ conversations, userId }: ConversationListProps) {
  return (
    <ul className="space-y-1 p-2">
      {conversations.map((conversation) => {
        const { id, name, lastMessage, unreadCount } = conversation
        const isUnread = unreadCount > 0

        return (
          <li key={id}>
            <NavLink
              to={`/admin/chat/${id}`}
              preventScrollReset
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg p-2 ${isActive ? 'bg-brand-light' : 'hover:bg-gray-100'}`
              }
            >
              <ConversationIcon conversation={conversation} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={`flex-1 truncate ${isUnread ? 'font-bold' : 'font-medium'}`}>{name}</span>
                  {lastMessage && (
                    <span className="shrink-0 text-xs text-gray-600">{formatSentAt(lastMessage.sentAt)}</span>
                  )}
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <span className={`flex-1 truncate ${isUnread ? 'font-semibold' : 'text-gray-600'}`}>
                    {getPreview(conversation, userId)}
                  </span>
                  {isUnread && (
                    <span className="min-w-5 shrink-0 rounded-full bg-red-700 px-1 text-center text-xs leading-5 font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                      <span className="sr-only"> tin chưa đọc</span>
                    </span>
                  )}
                </span>
              </span>
            </NavLink>
          </li>
        )
      })}
    </ul>
  )
}
