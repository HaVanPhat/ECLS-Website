import { Link } from 'react-router'
import type { ChatbotMessage } from '../../chatbotStore.ts'
import { formatDateOnly, formatPrice, formatPriceRange } from '../../format.ts'
import Icon from '../Icon.tsx'
import OrderStatusBadge from '../OrderStatusBadge.tsx'

type ChatbotBubbleProps = {
  message: ChatbotMessage
  // Gọi khi khách bấm sang trang khác.
  onNavigate: () => void
}

const cardClass = 'flex items-center gap-3 rounded-xl bg-white p-2 text-sm shadow-sm transition hover:shadow-md'

// Một câu trong khung chat. Câu của khách nằm bên phải, câu của chatbot bên trái kèm các thẻ bấm được.
export default function ChatbotBubble({ message, onNavigate }: ChatbotBubbleProps) {
  if (message.isFromUser) {
    return (
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-2 wrap-anywhere text-white">
        {message.text}
      </p>
    )
  }

  const { products = [], orders = [], documents = [] } = message.reply ?? {}

  return (
    <div className="space-y-2">
      <p className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-white px-4 py-2 wrap-anywhere whitespace-pre-line shadow-sm">
        {message.text}
      </p>

      {products.map((product) => (
        <Link key={product.id} to={`/products/${product.id}`} onClick={onNavigate} className={cardClass}>
          {product.imageUrl ? (
            <img src={product.imageUrl} alt="" className="size-14 rounded-lg object-contain" />
          ) : (
            <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-gray-100 text-gray-500">
              <Icon name="package" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-semibold">{product.name}</span>
            <span className="font-bold text-brand-vivid">{formatPriceRange(product.minPrice, product.maxPrice)}</span>
            {!product.inStock && <span className="ml-2 text-gray-600">Hết hàng</span>}
          </span>
        </Link>
      ))}

      {orders.map((order) => (
        <Link key={order.id} to={`/orders/${order.id}`} onClick={onNavigate} className={`${cardClass} justify-between p-3`}>
          <span>
            <span className="font-semibold">Đơn #{order.id}</span>
            <span className="ml-2 text-gray-600">{formatDateOnly(order.createdAt)}</span>
            <span className="block font-bold text-brand-vivid">{formatPrice(order.totalAmount)}</span>
          </span>
          <OrderStatusBadge status={order.status} />
        </Link>
      ))}

      {documents.map((document) => (
        <Link
          key={document.slug}
          to={`/documents/${document.slug}`}
          onClick={onNavigate}
          className="flex w-fit items-center gap-1.5 text-sm text-brand-dark underline"
        >
          <Icon name="document" className="size-4" />
          Nguồn: {document.title}
        </Link>
      ))}
    </div>
  )
}
