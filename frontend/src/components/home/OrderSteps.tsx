import Icon, { type IconName } from '../Icon.tsx'

const steps: { icon: IconName; text: string }[] = [
  { icon: 'cart', text: 'Đặt hàng, ghim vị trí nhận' },
  { icon: 'check', text: 'Nhân viên xác nhận đơn' },
  { icon: 'truck', text: 'Giao tới địa chỉ của bạn' },
  { icon: 'payment', text: 'Nhận hàng rồi trả tiền' },
]

// Giải thích đường đi của một đơn hàng.
export default function OrderSteps() {
  return (
    <section className="relative mt-10 overflow-hidden rounded-2xl p-5 md:p-8">
      <img src="/banners/ke-hang.jpg" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-brand-navy/75" />
      <h2 className="relative text-xl font-bold text-white md:text-2xl">Đơn hàng đi tới tay bạn thế nào?</h2>
      <ol className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.icon} className="rounded-xl bg-white p-4 font-semibold">
            <Icon name={step.icon} className="mb-2 size-8 text-brand-vivid" />
            {index + 1}. {step.text}
          </li>
        ))}
      </ol>
    </section>
  )
}
