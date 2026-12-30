import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { ApiError, askChatbot } from './api.ts'
import { useAuthStore } from './authStore.ts'
import type { ChatbotReply, Faq } from './types.ts'

export type ChatbotMessage = {
  id: number
  isFromUser: boolean
  text: string
  // Câu báo lỗi thì không gửi lại cho AI ở lượt sau.
  isFailed?: boolean
  // Sản phẩm, đơn hàng, tài liệu đi kèm câu trả lời của AI.
  reply?: ChatbotReply
}

type ChatbotState = {
  messages: ChatbotMessage[]
  isSending: boolean
  ask: (question: string) => Promise<void>
  addFaq: (faq: Faq) => void
  clear: () => void
}

// Backend chỉ nhận chừng này câu cũ.
const maxHistory = 10

function createMessage(messages: ChatbotMessage[], message: Omit<ChatbotMessage, 'id'>): ChatbotMessage {
  return { ...message, id: (messages.at(-1)?.id ?? 0) + 1 }
}

// Tăng lên mỗi khi xóa cuộc trò chuyện, để câu trả lời về trễ không rơi vào cuộc trò chuyện mới.
let conversation = 0

// Kho giữ cuộc trò chuyện. Dùng sessionStorage thay cho localStorage: chuyển trang hay tải lại vẫn còn,
// đóng tab thì mất. Để ở kho chứ không ở component, nên đóng khung chat lúc đang chờ vẫn nhận được câu trả lời.
export const useChatbotStore = create<ChatbotState>()(
  persist(
    (set, get) => {
      function add(message: Omit<ChatbotMessage, 'id'>) {
        set(({ messages }) => ({ messages: [...messages, createMessage(messages, message)] }))
      }

      return {
        messages: [],
        isSending: false,
        ask: async (question) => {
          const history = get()
            .messages.filter((message) => !message.isFailed)
            .slice(-maxHistory)
            .map(({ isFromUser, text }) => ({ isFromUser, text }))
          const current = conversation
          add({ isFromUser: true, text: question })
          set({ isSending: true })

          let answer: Omit<ChatbotMessage, 'id'>
          try {
            const reply = await askChatbot(question, history)
            answer = { isFromUser: false, text: reply.text, reply, isFailed: !reply.isAiAvailable }
          } catch (error) {
            const text = error instanceof ApiError ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại sau.'
            answer = { isFromUser: false, text, isFailed: true }
          }

          if (current !== conversation) return
          add(answer)
          set({ isSending: false })
        },
        // Câu trả lời có sẵn, không gọi AI nên không tốn lượt.
        addFaq: ({ question, answer }) => {
          add({ isFromUser: true, text: question })
          add({ isFromUser: false, text: answer })
        },
        clear: () => {
          conversation++
          set({ messages: [], isSending: false })
        },
      }
    },
    {
      name: 'chatbot',
      storage: createJSONStorage(() => sessionStorage),
      // Không lưu isSending: tải lại trang lúc đang chờ thì câu trả lời đó mất rồi, không chờ mãi được.
      partialize: ({ messages }) => ({ messages }),
    },
  ),
)

// Đăng xuất hoặc đổi tài khoản thì xóa, để người dùng sau trên cùng máy không thấy đơn hàng của người trước.
// Khách vừa đăng nhập thì giữ lại, vì họ thường đăng nhập để hỏi tiếp về đơn hàng.
useAuthStore.subscribe((state, previous) => {
  if (previous.session && previous.session.user.id !== state.session?.user.id) {
    useChatbotStore.getState().clear()
  }
})
