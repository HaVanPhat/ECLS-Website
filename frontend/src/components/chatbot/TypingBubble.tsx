// Mỗi chấm nảy trễ hơn chấm trước một chút, nên nhìn như sóng chạy từ trái sang phải.
const delays = ['0ms', '160ms', '320ms']

// Bong bóng ba chấm, hiện lúc chờ chatbot trả lời.
// Vẫn nảy cả khi Windows tắt hiệu ứng, vì chuyển động rất nhỏ và cho khách biết web chưa bị đơ.
export default function TypingBubble() {
  return (
    <div className="w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-3.5 shadow-sm">
      {/* Ba chấm chỉ để nhìn, còn trình đọc màn hình đọc dòng chữ này. */}
      <span className="sr-only">Đang trả lời...</span>
      <div aria-hidden="true" className="flex gap-1">
        {delays.map((delay) => (
          <span
            key={delay}
            style={{ animationDelay: delay }}
            className="size-2 animate-typing rounded-full bg-gray-400"
          />
        ))}
      </div>
    </div>
  )
}
