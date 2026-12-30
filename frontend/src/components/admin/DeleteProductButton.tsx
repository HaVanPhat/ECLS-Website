import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { deleteProduct } from '../../api.ts'

type DeleteProductButtonProps = {
  product: { id: number; name: string }
  onDeleted: () => void
}

const buttonClass =
  'btn-secondary px-3 py-2'

// Nút xóa hẳn sản phẩm, dùng ở cả danh sách và trang sửa sản phẩm.
export default function DeleteProductButton({ product, onDeleted }: DeleteProductButtonProps) {
  const queryClient = useQueryClient()
  // Bấm "Xóa" thì hỏi lại một lần, vì xóa rồi không lấy lại được.
  const [isConfirming, setIsConfirming] = useState(false)
  const remove = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      onDeleted()
    },
    onError: () => setIsConfirming(false),
  })

  return (
    <>
      {isConfirming ? (
        <>
          <span>Xóa hẳn?</span>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            className="btn-danger px-3 py-2"
          >
            Xác nhận xóa
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => setIsConfirming(false)}
            className={buttonClass}
          >
            Không xóa
          </button>
        </>
      ) : (
        <button
          type="button"
          aria-label={`Xóa: ${product.name}`}
          onClick={() => {
            // Bỏ câu báo lỗi của lần xóa trước.
            remove.reset()
            setIsConfirming(true)
          }}
          className={buttonClass}
        >
          Xóa
        </button>
      )}
      {remove.isError && (
        <p role="alert" className="w-full whitespace-normal text-red-700">
          {remove.error.message}
        </p>
      )}
    </>
  )
}
