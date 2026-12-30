import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.tsx'
import ChatbotPanel from './ChatbotPanel.tsx'

// Nút tròn ở góc phải dưới. Bấm vào thì mở khung chat.
export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  // Đóng khung chat thì đưa con trỏ bàn phím về nút tròn, để người dùng bàn phím không bị lạc.
  useEffect(() => {
    if (!isOpen && wasOpen.current) buttonRef.current?.focus()
    wasOpen.current = isOpen
  }, [isOpen])

  if (isOpen) return <ChatbotPanel onClose={() => setIsOpen(false)} />

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => setIsOpen(true)}
      aria-label="Mở trợ lý mua hàng"
      title="Hỏi trợ lý mua hàng"
      className="btn-primary fixed right-4 bottom-4 z-40 grid size-14 place-items-center shadow-lg md:right-6 md:bottom-6"
    >
      <Icon name="chat" className="size-7" />
    </button>
  )
}
