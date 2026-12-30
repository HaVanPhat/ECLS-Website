import { useForm } from 'react-hook-form'
import { submitWorkTask } from '../../api.ts'
import type { WorkTask } from '../../types.ts'
import { validateDocument } from '../../workTaskFiles.ts'
import DocumentField from './DocumentField.tsx'

type SubmitTaskFormProps = {
  task: WorkTask
  onClose: () => void
}

// Form gửi kiểm tra: người làm nộp file báo cáo nếu có.
export default function SubmitTaskForm({ task, onClose }: SubmitTaskFormProps) {
  const {
    register: field,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ report: FileList | null }>()

  async function onSubmit({ report }: { report: FileList | null }) {
    try {
      await submitWorkTask(task.id, report?.[0])
    } catch (error) {
      setError('root', { message: (error as Error).message })
      return
    }
    onClose()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-3 max-w-xl space-y-3">
      <DocumentField
        label={task.reportName ? 'Thay file báo cáo (bỏ trống thì giữ file cũ)' : 'File báo cáo (không bắt buộc)'}
        error={errors.report?.message}
        {...field('report', { validate: validateDocument })}
      />
      {errors.root && (
        <p role="alert" className="text-red-700">
          {errors.root.message}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-primary px-4 py-2"
        >
          {isSubmitting ? 'Đang gửi...' : 'Gửi'}
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="btn-secondary px-4 py-2"
        >
          Thôi
        </button>
      </div>
    </form>
  )
}
