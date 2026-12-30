import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ChangeEvent } from 'react'
import { updateProductImage } from '../../api.ts'
import { readClipboardImage } from '../../clipboardImage.ts'
import type { AdminProductDetail } from '../../types.ts'
import ProductImage from '../ProductImage.tsx'

type ProductImageFormProps = {
  product: AdminProductDetail
}

const maxMegabytes = 5

export default function ProductImageForm({ product }: ProductImageFormProps) {
  const queryClient = useQueryClient()
  const upload = useMutation({
    // 'clipboard' là bấm nút "Dán ảnh", lúc đó mới đi lấy ảnh từ bộ nhớ tạm.
    mutationFn: async (source: File | 'clipboard') => {
      const file = source === 'clipboard' ? await readClipboardImage() : source
      // Báo ngay, không phải chờ gửi hết file lớn rồi mới biết. Backend vẫn kiểm tra lại.
      if (file.size > maxMegabytes * 1024 * 1024) throw new Error(`Ảnh tối đa ${maxMegabytes} MB.`)
      await updateProductImage(product.id, file)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-product'] }),
  })

  const { mutate, isPending } = upload

  // Nhấn Ctrl+V ở bất kỳ đâu trên trang đều dán được, nên phải nghe trên cả document.
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      // Đang gõ trong ô chữ thì bỏ qua: chữ chép từ Word, Excel có thể kèm ảnh, dán vào là đổi ảnh ngoài ý muốn.
      const isTyping =
        event.target instanceof Element && event.target.closest('textarea, input:not([type=file], [type=checkbox])')
      if (isTyping || isPending) return

      const image = Array.from(event.clipboardData?.files ?? []).find((file) => file.type.startsWith('image/'))
      if (image) mutate(image)
    }

    document.addEventListener('paste', handlePaste)
    // Rời trang thì thôi nghe, để không đổi ảnh khi đang ở trang khác.
    return () => document.removeEventListener('paste', handlePaste)
  }, [mutate, isPending])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Xóa lựa chọn cũ, để chọn lại đúng file vừa bị lỗi thì trình duyệt vẫn báo có thay đổi.
    event.target.value = ''
    if (file) upload.mutate(file)
  }

  return (
    <section className="rounded-lg bg-white p-4 shadow-sm md:p-6">
      <h2 className="mb-3 text-lg font-semibold">Ảnh sản phẩm</h2>
      <div className="max-w-80">
        <ProductImage imageUrl={product.imageUrl} name={product.name} />
      </div>
      {/* Ô chọn file nằm ẩn trong label, bấm vào chữ là mở được. Vẫn dùng được bằng bàn phím. */}
      <div className="mt-3 flex flex-wrap gap-3">
        <label className="cursor-pointer rounded-md border border-brand px-4 py-2 text-brand-dark focus-within:outline-2 hover:bg-brand-light">
          {upload.isPending ? 'Đang tải ảnh lên...' : product.imageUrl ? 'Đổi ảnh' : 'Chọn ảnh'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={upload.isPending}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
        <button
          type="button"
          disabled={upload.isPending}
          onClick={() => upload.mutate('clipboard')}
          className="cursor-pointer rounded-md border border-brand px-4 py-2 text-brand-dark hover:bg-brand-light disabled:cursor-default disabled:opacity-60"
        >
          Dán ảnh
        </button>
      </div>
      <p className="mt-2 text-sm text-gray-600">
        Ảnh JPG, PNG hoặc WebP, tối đa {maxMegabytes} MB. Có thể sao chép ảnh rồi bấm "Dán ảnh" hoặc nhấn Ctrl+V.
        Chọn hoặc dán xong là lưu luôn.
      </p>
      {upload.isError && (
        <p role="alert" className="mt-2 text-red-700">
          {upload.error.message}
        </p>
      )}
    </section>
  )
}
