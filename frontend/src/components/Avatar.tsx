type AvatarProps = {
  avatarUrl: string | null
  fullName: string
  // Cạnh của ảnh, tính bằng px.
  size?: number
}

// Ảnh đại diện hình tròn, kích thước cố định.
// object-cover cắt ảnh cho vừa khung, nên ảnh dọc, ngang hay rất lớn đều không làm khung to ra.
// Chưa có ảnh thì hiện chữ cái đầu của tên.
export default function Avatar({ avatarUrl, fullName, size = 100 }: AvatarProps) {
  // Ghi thẳng bằng style chứ không dùng class của Tailwind, để ảnh không bao giờ to theo cỡ gốc
  // khi Vite đang chạy chưa kịp sinh class mới.
  const avatarSize = { width: size, height: size }

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`Ảnh đại diện của ${fullName}`}
        style={avatarSize}
        className="shrink-0 rounded-full object-cover"
      />
    )
  }

  // Tên tiếng Việt đứng cuối, ví dụ "Nguyễn Văn An" thì lấy chữ A.
  const firstName = fullName.trim().split(/\s+/).at(-1) ?? ''
  return (
    <div
      aria-hidden="true"
      style={avatarSize}
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-brand-dark ${size < 60 ? 'bg-blue-100' : 'bg-brand-light text-xl'}`}
    >
      {firstName.charAt(0).toUpperCase()}
    </div>
  )
}
