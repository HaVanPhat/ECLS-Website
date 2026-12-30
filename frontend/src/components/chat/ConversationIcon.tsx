import type { Conversation } from '../../types.ts'
import Avatar from '../Avatar.tsx'
import Icon from '../Icon.tsx'

// Hình tròn của một cuộc trò chuyện: chat riêng là ảnh người kia, nhóm và kênh Thông báo là biểu tượng.
export default function ConversationIcon({ conversation }: { conversation: Conversation }) {
  if (conversation.type === 'Direct') {
    return <Avatar avatarUrl={conversation.avatarUrl} fullName={conversation.name} size={44} />
  }

  const isAnnouncement = conversation.type === 'Announcement'
  return (
    <span
      className={`grid size-11 shrink-0 place-items-center rounded-full ${isAnnouncement ? 'bg-brand-vivid text-white' : 'bg-blue-100 text-brand-dark'}`}
    >
      <Icon name={isAnnouncement ? 'announcement' : 'accounts'} className="size-5" />
    </span>
  )
}
