import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { Fragment, useEffect, type RefObject } from 'react'
import { getChatMessages, markChatRead } from '../../api.ts'
import { formatDateOnly, formatTime } from '../../format.ts'
import type { Conversation } from '../../types.ts'
import Avatar from '../Avatar.tsx'

type MessageListProps = {
  conversation: Conversation
  userId: number
  ref: RefObject<HTMLDivElement | null>
}

export default function MessageList({ conversation, userId, ref }: MessageListProps) {
  const { id, type, unreadCount } = conversation

  // Mỗi "trang" là một đoạn tin. Đoạn đầu tiên là tin mới nhất, mỗi lần tải thêm là lùi về tin cũ hơn.
  const messagesQuery = useInfiniteQuery({
    queryKey: ['chat', userId, 'messages', id],
    queryFn: ({ pageParam }) => getChatMessages(id, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasOlder ? lastPage.items[0].id : undefined),
  })
  const messages = messagesQuery.data?.pages.toReversed().flatMap((page) => page.items) ?? []
  const newestId = messages.at(-1)?.id

  // Báo đã đọc xong thì backend gửi tín hiệu qua SignalR, nên số chưa đọc tự tải lại.
  const { mutate: markRead } = useMutation({ mutationFn: (messageId: number) => markChatRead(id, messageId) })

  useEffect(() => {
    // Tab đang bị ẩn thì chưa phải là đã đọc, chờ người dùng quay lại tab.
    function markReadIfVisible() {
      if (!document.hidden && unreadCount > 0 && newestId) markRead(newestId)
    }
    markReadIfVisible()
    document.addEventListener('visibilitychange', markReadIfVisible)
    return () => document.removeEventListener('visibilitychange', markReadIfVisible)
  }, [unreadCount, newestId, markRead])

  return (
    // flex-col-reverse làm khung bắt đầu từ dưới cùng. Nhờ vậy mở ra là thấy tin mới nhất,
    // và tải thêm tin cũ ở trên thì chỗ đang đọc không bị nhảy.
    <div ref={ref} className="flex flex-1 flex-col-reverse overflow-y-auto overscroll-contain bg-page p-3">
      <div>
        {messagesQuery.isPending && <p className="text-center text-gray-600">Đang tải tin nhắn...</p>}
        {messagesQuery.isError && (
          <p role="alert" className="text-center text-red-700">
            {messagesQuery.error.message}
          </p>
        )}
        {messagesQuery.isSuccess && messages.length === 0 && (
          <p className="text-center text-gray-600">Chưa có tin nhắn nào.</p>
        )}
        {messagesQuery.hasNextPage && (
          <button
            type="button"
            disabled={messagesQuery.isFetchingNextPage}
            onClick={() => messagesQuery.fetchNextPage()}
            // Trình duyệt giữ một phần tử đứng yên khi có nội dung chèn vào. Không cho nó chọn nút này,
            // để nó giữ tin đang đọc.
            className="btn-secondary mx-auto block px-4 py-1.5 text-sm [overflow-anchor:none]"
          >
            {messagesQuery.isFetchingNextPage ? 'Đang tải...' : 'Xem tin cũ hơn'}
          </button>
        )}

        {/* role="log" để trình đọc màn hình tự đọc tin mới. */}
        <ol role="log" aria-label="Tin nhắn">
          {messages.map((message, index) => {
            const previous = messages[index - 1]
            const date = formatDateOnly(message.sentAt)
            const isNewDay = !previous || formatDateOnly(previous.sentAt) !== date
            // Nhiều tin liền nhau của một người thì chỉ hiện tên và ảnh ở tin đầu.
            const isFirstOfSender = isNewDay || previous.senderId !== message.senderId
            const isMine = message.senderId === userId

            return (
              <Fragment key={message.id}>
                {isNewDay && <li className="my-3 text-center text-xs font-medium text-gray-600">{date}</li>}
                <li
                  className={`flex items-start gap-2 ${isMine ? 'justify-end' : ''} ${isFirstOfSender ? 'mt-3' : 'mt-1'}`}
                >
                  {!isMine && (
                    <div className="w-8 shrink-0">
                      {isFirstOfSender && (
                        <Avatar avatarUrl={message.senderAvatarUrl} fullName={message.senderName} size={32} />
                      )}
                    </div>
                  )}
                  <div className="max-w-[80%]">
                    {!isMine && isFirstOfSender && type !== 'Direct' && (
                      <p className="mb-0.5 text-xs font-medium text-gray-600">{message.senderName}</p>
                    )}
                    <div
                      className={`w-fit rounded-2xl px-3 py-2 ${isMine ? 'ml-auto rounded-br-sm bg-brand text-white' : 'rounded-tl-sm bg-white shadow-sm'}`}
                    >
                      <p className="wrap-anywhere whitespace-pre-line">{message.content}</p>
                      <p className={`text-right text-xs ${isMine ? 'text-white/80' : 'text-gray-600'}`}>
                        {formatTime(message.sentAt)}
                      </p>
                    </div>
                  </div>
                </li>
              </Fragment>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
