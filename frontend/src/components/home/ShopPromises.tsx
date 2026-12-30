import Icon, { type IconName } from '../Icon.tsx'

const promises: { icon: IconName; title: string; text: string }[] = [
  { icon: 'banknote', title: 'Trả tiền khi nhận', text: 'Thanh toán COD' },
  { icon: 'pin', title: 'Ghim vị trí giao', text: 'Chọn ngay trên bản đồ' },
  { icon: 'truck', title: 'Theo dõi đơn', text: 'Từ lúc đặt tới lúc giao' },
  { icon: 'store', title: 'Rõ nơi sản xuất', text: 'Ghi tên từng cơ sở' },
]

// Bốn điểm chính của web. Chỉ ghi những gì web đã làm được.
export default function ShopPromises() {
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-5 py-10 lg:grid-cols-4">
      {promises.map((promise) => (
        <li key={promise.icon} className="flex items-center gap-3 lg:justify-center">
          <Icon name={promise.icon} className="size-8 text-brand-vivid" />
          <div>
            <p className="font-semibold">{promise.title}</p>
            <p className="text-sm text-gray-600">{promise.text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
