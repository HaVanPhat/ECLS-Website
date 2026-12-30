import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getConversations } from '../../api.ts'
import { useAuthStore } from '../../authStore.ts'
import ConversationList from '../../components/chat/ConversationList.tsx'
import ConversationPanel from '../../components/chat/ConversationPanel.tsx'
import DirectChatDialog from '../../components/chat/DirectChatDialog.tsx'
import GroupCreateDialog from '../../components/chat/GroupCreateDialog.tsx'
import type { Conversation } from '../../types.ts'

// Chat nội bộ: danh sách bên trái, cuộc trò chuyện đang mở bên phải. Điện thoại thì mỗi lúc chỉ hiện một bên.
export default function AdminChatPage() {
  // AdminLayout đã chặn người chưa đăng nhập, nên ở đây luôn có user.
  const userId = useAuthStore((state) => state.session!.user.id)
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [dialog, setDialog] = useState<'direct' | 'group' | null>(null)
  const conversationsQuery = useQuery({
    queryKey: ['chat', userId, 'conversations'],
    queryFn: getConversations,
    // Cùng nhịp với số tin chưa đọc trên menu, phòng khi kết nối SignalR bị đứt. Đang lỗi thì thử lại sớm hơn.
    refetchInterval: (query) => (query.state.error ? 3000 : 30_000),
  })

  // Chat riêng vừa mở mà chưa có tin nào thì backend chưa cho vào danh sách, nên lấy thông tin gửi kèm lúc chuyển trang.
  const justOpened = location.state as Conversation | null
  const selected =
    conversationsQuery.data?.find((conversation) => conversation.id === Number(id)) ??
    (justOpened?.type === 'Direct' ? justOpened : undefined)

  function handleOpened(conversation: Conversation) {
    setDialog(null)
    navigate(`/admin/chat/${conversation.id}`, { state: conversation, preventScrollReset: true })
  }

  return (
    <>
      <title>Chat | ECLS</title>
      <div className="flex h-[calc(100dvh-13rem)] min-h-112 overflow-hidden rounded-xl bg-white shadow-sm">
        <section
          aria-label="Danh sách chat"
          className={`w-full flex-col border-gray-200 md:flex md:w-80 md:shrink-0 md:border-r ${id ? 'hidden' : 'flex'}`}
        >
          <div className="border-b border-gray-200 p-3">
            <h1 className="mb-2 text-xl font-bold">Chat nội bộ</h1>
            <div className="flex gap-2 text-sm">
              <button type="button" onClick={() => setDialog('direct')} className="btn-primary flex-1 px-3 py-2">
                Nhắn tin mới
              </button>
              <button type="button" onClick={() => setDialog('group')} className="btn-secondary flex-1 px-3 py-2">
                Tạo nhóm
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {conversationsQuery.isPending && <p className="p-4">Đang tải danh sách chat...</p>}
            {conversationsQuery.isError && (
              <p role="alert" className="p-4 text-red-700">
                {conversationsQuery.error.message}
              </p>
            )}
            {conversationsQuery.data && (
              <ConversationList conversations={conversationsQuery.data} userId={userId} />
            )}
          </div>
        </section>

        {/* Điện thoại thì cuộc trò chuyện che cả màn hình, để đủ chỗ đọc tin khi bàn phím hiện lên. */}
        <section
          aria-label="Cuộc trò chuyện"
          className={`min-w-0 flex-1 flex-col bg-white md:flex ${id ? 'flex max-md:fixed max-md:inset-0 max-md:z-40' : 'hidden'}`}
        >
          {selected ? (
            // key để đổi cuộc trò chuyện thì ô nhập và chỗ cuộn bắt đầu lại từ đầu.
            <ConversationPanel key={selected.id} conversation={selected} userId={userId} />
          ) : (
            <div className="m-auto p-4 text-center text-gray-600">
              {id && conversationsQuery.isSuccess ? (
                <>
                  <p>Không tìm thấy cuộc trò chuyện này. Có thể nhóm đã bị xóa hoặc bạn không còn trong nhóm.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/chat', { preventScrollReset: true })}
                    className="btn-secondary mt-3 px-4 py-2 md:hidden"
                  >
                    Về danh sách chat
                  </button>
                </>
              ) : (
                <p>{id ? 'Đang tải...' : 'Chọn một cuộc trò chuyện để xem tin nhắn.'}</p>
              )}
            </div>
          )}
        </section>
      </div>

      {dialog === 'direct' && <DirectChatDialog onOpened={handleOpened} onClose={() => setDialog(null)} />}
      {dialog === 'group' && <GroupCreateDialog onOpened={handleOpened} onClose={() => setDialog(null)} />}
    </>
  )
}
