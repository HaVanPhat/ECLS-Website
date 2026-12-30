import { useQuery } from '@tanstack/react-query'
import { getUnreadChatCount } from './api.ts'
import { useAuthStore, useIsStaff } from './authStore.ts'

// Tổng số tin chat nội bộ chưa đọc, khách thì luôn là 0.
export function useUnreadChatCount() {
  const isStaff = useIsStaff()
  const userId = useAuthStore((state) => state.session?.user.id)
  const { data = 0 } = useQuery({
    queryKey: ['chat', userId, 'unread-count'],
    queryFn: getUnreadChatCount,
    enabled: isStaff,
    // Bình thường useChatConnection báo là tải lại ngay. Vẫn tự hỏi mỗi 30 giây, phòng khi kết nối đó bị đứt.
    refetchInterval: 30_000,
  })

  return isStaff ? data : 0
}
