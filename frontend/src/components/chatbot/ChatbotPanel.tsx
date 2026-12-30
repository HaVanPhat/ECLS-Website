import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { getFaqs } from '../../api.ts'
import { useChatbotStore } from '../../chatbotStore.ts'
import Icon from '../Icon.tsx'
import ChatbotBubble from './ChatbotBubble.tsx'
import TypingBubble from './TypingBubble.tsx'

type ChatbotPanelProps = {
  onClose: () => void
}

// Trên điện thoại khung chat che gần hết màn hình, nên vài chỗ phải làm khác máy tính.
function isPhone() {
  return window.matchMedia('(max-width: 639px)').matches
}

export default function ChatbotPanel({ onClose }: ChatbotPanelProps) {
  const { messages, isSending, ask, addFaq, clear } = useChatbotStore()
  const [question, setQuestion] = useState('')
  const [isFaqOpen, setIsFaqOpen] = useState(false)
  const faqsQuery = useQuery({ queryKey: ['faqs'], queryFn: getFaqs, staleTime: Infinity })
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lastQuestionRef = useRef<HTMLDivElement>(null)
  const lastQuestionId = messages.findLast((message) => message.isFromUser)?.id

  // Chưa hỏi gì, hoặc AI vừa lỗi, thì hiện sẵn các câu hỏi để khách bấm.
  const showFaqs = isFaqOpen || messages.length === 0 || (!isSending && messages.at(-1)?.isFailed === true)

  // Điện thoại thì không tự chọn ô nhập, vì bàn phím hiện lên sẽ che các câu hỏi có sẵn.
  useEffect(() => {
    if (!isPhone()) inputRef.current?.focus()
  }, [])

  // Có câu mới thì đưa câu hỏi gần nhất lên đầu khung, để khách đọc câu trả lời từ đầu dù nó dài.
  useEffect(() => {
    const element = lastQuestionRef.current
    if (element) listRef.current?.scrollTo({ top: element.offsetTop - 12 })
  }, [messages])

  // Danh sách câu hỏi nằm cuối khung, mở ra thì cuộn tới đó.
  useEffect(() => {
    if (isFaqOpen) listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [isFaqOpen])

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const text = question.trim()
    if (!text || isSending) return
    setQuestion('')
    setIsFaqOpen(false)
    void ask(text)
  }

  // Bấm sang trang khác trên điện thoại thì đóng lại, để thấy trang vừa mở.
  function handleNavigate() {
    if (isPhone()) onClose()
  }

  return (
    <section
      role="dialog"
      aria-label="Trợ lý mua hàng"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      className="fixed inset-x-2 top-14 bottom-2 z-40 flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 sm:top-auto sm:right-6 sm:bottom-6 sm:left-auto sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-96"
    >
      <header className="flex items-center gap-2 bg-linear-to-r from-brand to-brand-vivid py-2 pr-2 pl-4 text-white">
        <Icon name="chat" />
        <h2 className="flex-1 font-semibold">Trợ lý mua hàng</h2>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="cursor-pointer rounded-full px-3 py-2 text-sm hover:bg-white/15"
          >
            Xóa hội thoại
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-white/15"
        >
          <Icon name="close" className="size-5" />
        </button>
      </header>

      {/* role="log" để trình đọc màn hình tự đọc câu trả lời mới. overscroll-contain để cuộn hết thì trang sau không cuộn theo. */}
      <div ref={listRef} role="log" className="relative flex-1 space-y-3 overflow-y-auto overscroll-contain bg-page p-3">
        <ChatbotBubble
          message={{
            id: 0,
            isFromUser: false,
            text: 'Chào bạn! Mình giúp bạn tìm sản phẩm, xem chính sách và tra cứu đơn hàng. Bạn muốn hỏi gì?',
          }}
          onNavigate={handleNavigate}
        />
        {messages.map((message) => (
          <div key={message.id} ref={message.id === lastQuestionId ? lastQuestionRef : undefined}>
            <ChatbotBubble message={message} onNavigate={handleNavigate} />
          </div>
        ))}
        {isSending && <TypingBubble />}

        {showFaqs && faqsQuery.data && (
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Câu hỏi thường gặp</p>
            <ul className="flex flex-wrap gap-2">
              {faqsQuery.data.map((faq) => (
                <li key={faq.question}>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      setIsFaqOpen(false)
                      addFaq(faq)
                    }}
                    className="btn-secondary px-3 py-1.5 text-left text-sm"
                  >
                    {faq.question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 p-3">
        {!showFaqs && (
          <button
            type="button"
            onClick={() => setIsFaqOpen(true)}
            className="mb-2 cursor-pointer text-sm font-medium text-brand-vivid hover:underline"
          >
            Xem câu hỏi thường gặp
          </button>
        )}
        <form onSubmit={handleSubmit} className="flex gap-2">
          {/* Chữ 16px (text-base), nhỏ hơn thì iPhone tự phóng to trang khi bấm vào ô. */}
          <input
            ref={inputRef}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={500}
            aria-label="Câu hỏi của bạn"
            placeholder="Nhập câu hỏi..."
            autoComplete="off"
            className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-2 text-base"
          />
          <button
            type="submit"
            disabled={isSending || question.trim() === ''}
            aria-label="Gửi"
            className="btn-primary grid size-11 shrink-0 place-items-center"
          >
            <Icon name="send" className="size-5" />
          </button>
        </form>
        <p className="mt-2 text-xs text-gray-600">
          AI trả lời nên có thể sai. Đừng nhập tên, số điện thoại, địa chỉ hay mật khẩu.{' '}
          <Link to="/documents/chinh-sach-bao-mat" onClick={handleNavigate} className="text-brand-dark underline">
            Xem chính sách bảo mật
          </Link>
        </p>
      </div>
    </section>
  )
}
