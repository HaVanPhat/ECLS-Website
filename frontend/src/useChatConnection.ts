import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuthStore, useIsStaff } from './authStore.ts'

const retryDelay = 5000

// Giữ một đường kết nối luôn mở tới backend bằng SignalR. Backend báo có gì mới trong chat thì tải lại dữ liệu chat.
// Lời báo không kèm nội dung tin. Tin nhắn vẫn lấy qua API, nơi kiểm tra quyền.
export function useChatConnection() {
  const queryClient = useQueryClient()
  const isStaff = useIsStaff()
  const token = useAuthStore((state) => state.session?.token)

  useEffect(() => {
    if (!isStaff || !token) return

    let isStopped = false
    let stop = () => {}

    // Khóa của mọi dữ liệu chat đều bắt đầu bằng 'chat', nên một lệnh là đủ.
    const refreshChat = () => void queryClient.invalidateQueries({ queryKey: ['chat'] })

    async function connect(accessToken: string) {
      // Chỉ nhân viên mới tải thư viện này, để trang của khách không nặng thêm.
      const { HubConnectionBuilder, LogLevel } = await import('@microsoft/signalr')
      if (isStopped) return

      const connection = new HubConnectionBuilder()
        .withUrl('/hubs/chat', { accessTokenFactory: () => accessToken })
        .withAutomaticReconnect({ nextRetryDelayInMilliseconds: () => retryDelay })
        .configureLogging(LogLevel.None)
        .build()
      stop = () => void connection.stop()

      connection.on('ConversationChanged', refreshChat)
      // Lúc mất kết nối có thể đã bỏ lỡ tin.
      connection.onreconnected(refreshChat)

      // withAutomaticReconnect chỉ nối lại khi đã từng nối được, nên lần đầu phải tự thử lại.
      while (!isStopped) {
        try {
          await connection.start()
          refreshChat()
          return
        } catch {
          await new Promise((resolve) => setTimeout(resolve, retryDelay))
        }
      }
    }

    // Không tải được thư viện thì bỏ qua, vì số tin chưa đọc vẫn tự hỏi lại mỗi 30 giây.
    connect(token).catch(() => {})

    // Đăng xuất hoặc đổi vé thì đóng kết nối cũ.
    return () => {
      isStopped = true
      stop()
    }
  }, [isStaff, token, queryClient])
}
