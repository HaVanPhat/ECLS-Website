import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { sendChatMessage } from '../../api.ts'
import Icon from '../Icon.tsx'

type MessageFormProps = {
  conversationId: number
  onSent: () => void
}

export default function MessageForm({ conversationId, onSent }: MessageFormProps) {
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const send = useMutation({
    mutationFn: (text: string) => sendChatMessage(conversationId, text),
    onSuccess: async (_, text) => {
      // Trong lúc chờ mà đã gõ tiếp thì giữ lại chữ mới.
      setContent((current) => (current.trim() === text ? '' : current))
      await queryClient.invalidateQueries({ queryKey: ['chat'] })
      onSent()
    },
  })

  const text = content.trim()

  function handleSubmit(event: SubmitEvent | KeyboardEvent) {
    event.preventDefault()
    if (text && !send.isPending) send.mutate(text)
  }

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-200 p-3">
      {send.isError && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {send.error.message}
        </p>
      )}
      <div className="flex items-end gap-2">
        {/* field-sizing-content làm ô tự cao lên theo số dòng. */}
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={(event) => {
            // Enter để gửi, Shift + Enter để xuống dòng. isComposing là bộ gõ tiếng Việt đang ghép chữ, chưa gõ xong.
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event)
          }}
          rows={1}
          maxLength={2000}
          aria-label="Nội dung tin nhắn"
          placeholder="Nhập tin nhắn..."
          className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none rounded-3xl border border-gray-300 px-4 py-2 text-base"
        />
        <button
          type="submit"
          disabled={!text || send.isPending}
          aria-label="Gửi"
          className="btn-primary grid size-11 shrink-0 place-items-center"
        >
          <Icon name="send" className="size-5" />
        </button>
      </div>
    </form>
  )
}
