import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateOrderStatus } from '../../api.ts'
import type { OrderStatus } from '../../types.ts'

type NextStatusButtonProps = {
  orderId: number
  // Backend tính sẵn bước tiếp theo, null khi đơn đã kết thúc.
  nextStatus: OrderStatus | null
}

// Chữ trên nút, xếp theo trạng thái sẽ chuyển tới.
const buttonLabels: Partial<Record<OrderStatus, string>> = {
  Confirmed: 'Xác nhận đơn',
  Shipping: 'Chuyển sang đang giao',
  Completed: 'Hoàn thành đơn',
}

export default function NextStatusButton({ orderId, nextStatus }: NextStatusButtonProps) {
  const queryClient = useQueryClient()
  const update = useMutation({
    mutationFn: (status: OrderStatus) => updateOrderStatus(orderId, status),
    // Lỗi cũng tải lại đơn, vì người khác có thể vừa đổi trạng thái.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin-order'] }),
  })

  return (
    <>
      {nextStatus && (
        <button
          type="button"
          disabled={update.isPending}
          onClick={() => update.mutate(nextStatus)}
          className="btn-primary px-6 py-2.5"
        >
          {update.isPending ? 'Đang lưu...' : buttonLabels[nextStatus]}
        </button>
      )}
      {update.isError && (
        <p role="alert" className="w-full text-red-700">
          {update.error.message}
        </p>
      )}
    </>
  )
}
