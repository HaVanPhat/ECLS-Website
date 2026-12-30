import { useEffect, useRef, type ReactNode } from 'react'
import Icon from '../Icon.tsx'

type ChatDialogProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

// Cửa sổ nhỏ dùng chung của phần chat. Vẽ ra là mở luôn, đóng thì nơi dùng gỡ nó đi.
export default function ChatDialog({ title, onClose, children }: ChatDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  // showModal là cửa sổ có sẵn của trình duyệt: tự khóa phần trang phía sau và đóng được bằng phím Esc.
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="chat-dialog-title"
      className="m-auto max-h-[85dvh] w-[calc(100%-1rem)] max-w-md rounded-xl bg-white p-4 text-gray-900 backdrop:bg-black/50"
    >
      <div className="mb-3 flex items-center gap-2">
        <h2 id="chat-dialog-title" className="flex-1 text-lg font-semibold wrap-anywhere">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Đóng"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-gray-100"
        >
          <Icon name="close" className="size-5" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
