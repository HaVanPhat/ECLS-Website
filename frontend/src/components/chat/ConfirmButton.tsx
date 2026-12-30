import { useState } from 'react'

type ConfirmButtonProps = {
  label: string
  // Dùng khi có nhiều nút cùng chữ, ví dụ nút Xóa ở từng thành viên.
  ariaLabel?: string
  // Nói rõ chuyện gì sẽ xảy ra.
  question?: string
  confirmLabel: string
  disabled: boolean
  onConfirm: () => void
}

// Nút hỏi lại một lần trước khi làm, dùng cho việc không lấy lại được.
export default function ConfirmButton({
  label,
  ariaLabel,
  question,
  confirmLabel,
  disabled,
  onConfirm,
}: ConfirmButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false)

  if (!isConfirming) {
    return (
      <button
        type="button"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setIsConfirming(true)}
        className="btn-secondary px-3 py-1.5"
      >
        {label}
      </button>
    )
  }

  return (
    <>
      {question && <p className="w-full">{question}</p>}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setIsConfirming(false)
          onConfirm()
        }}
        className="btn-danger px-3 py-1.5"
      >
        {confirmLabel}
      </button>
      <button type="button" onClick={() => setIsConfirming(false)} className="btn-secondary px-3 py-1.5">
        Thôi
      </button>
    </>
  )
}
