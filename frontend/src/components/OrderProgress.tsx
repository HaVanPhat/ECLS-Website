import type { OrderStatus } from '../types.ts'
import Icon, { type IconName } from './Icon.tsx'

// Các bước của một đơn, xếp đúng thứ tự. Đơn hủy không nằm trong này.
const steps: { status: OrderStatus; label: string; icon: IconName }[] = [
  { status: 'Pending', label: 'Chờ xác nhận', icon: 'orders' },
  { status: 'Confirmed', label: 'Đã xác nhận', icon: 'check' },
  { status: 'Shipping', label: 'Đang giao', icon: 'truck' },
  { status: 'Completed', label: 'Hoàn thành', icon: 'success' },
]

type OrderProgressProps = {
  status: OrderStatus
  cancelReason: string | null
}

// Thanh tiến trình cho khách biết đơn đang tới đâu. Đơn đã hủy thì hiện khung đỏ kèm lý do.
export default function OrderProgress({ status, cancelReason }: OrderProgressProps) {
  if (status === 'Cancelled') {
    return (
      <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 md:px-6">
        <p className="font-semibold">Đơn này đã hủy</p>
        {cancelReason && <p className="mt-1 wrap-anywhere">Lý do hủy: {cancelReason}</p>}
      </div>
    )
  }

  const currentIndex = steps.findIndex((step) => step.status === status)

  return (
    <ol className="isolate mb-4 grid grid-cols-4 rounded-xl bg-white px-2 py-5 shadow-sm">
      {steps.map((step, index) => {
        const isReached = index <= currentIndex
        return (
          <li
            key={step.status}
            aria-current={index === currentIndex ? 'step' : undefined}
            className="relative flex flex-col items-center gap-2 text-center"
          >
            {/* Đoạn nối từ bước trước tới bước này. Hình tròn có z-10 nên nằm trên đoạn nối. */}
            {index > 0 && (
              <span
                className={`absolute top-5.5 right-1/2 h-1 w-full ${isReached ? 'bg-brand-vivid' : 'bg-gray-200'}`}
              />
            )}
            <span
              className={`relative z-10 grid size-12 place-items-center rounded-full ${isReached ? 'bg-linear-to-br from-brand-vivid to-brand text-white' : 'bg-gray-200 text-gray-500'}`}
            >
              <Icon name={step.icon} />
            </span>
            <span className={`text-sm ${index === currentIndex ? 'font-bold text-brand' : isReached ? '' : 'text-gray-500'}`}>
              {step.label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
