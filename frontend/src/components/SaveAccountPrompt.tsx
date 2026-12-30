import { askBrowserToSavePassword, rememberEmail } from '../savedAccount.ts'

type SaveAccountPromptProps = {
  email: string
  password: string
  onDone: () => void
}

// Hiện ngay sau khi đăng ký xong, hỏi khách có muốn lưu tài khoản trên máy này không.
export default function SaveAccountPrompt({ email, password, onDone }: SaveAccountPromptProps) {
  function save() {
    rememberEmail(email)
    askBrowserToSavePassword(email, password)
    onDone()
  }

  return (
    <div className="mx-auto max-w-md rounded-xl bg-white p-6 shadow-sm">
      <title>Đăng ký thành công | ECLS</title>
      <h1 className="mb-4 text-2xl font-bold">Đăng ký thành công</h1>
      <p className="mb-2 wrap-anywhere">
        Bạn có muốn lưu tài khoản <strong>{email}</strong> và mật khẩu trên máy này không? Lần sau trang đăng nhập sẽ
        điền sẵn.
      </p>
      <p className="mb-6 text-sm text-gray-600">
        Mật khẩu do trình duyệt giữ. Nếu trình duyệt hỏi, hãy bấm Lưu. Không nên lưu trên máy dùng chung.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={save}
          className="btn-primary px-6 py-2.5"
        >
          Lưu
        </button>
        <button
          type="button"
          onClick={onDone}
          className="btn-secondary px-6 py-2.5"
        >
          Không lưu
        </button>
      </div>
    </div>
  )
}
