// Tên ảnh trong thư mục public/banners/trang. Gõ sai tên thì TypeScript báo lỗi ngay.
export type BannerName =
  | 'cai-dat'
  | 'cong-viec'
  | 'danh-muc'
  | 'dat-hang'
  | 'dia-chi'
  | 'doanh-thu'
  | 'don-hang'
  | 'gio-hang'
  | 'lich-su'
  | 'tai-khoan'
  | 'san-pham'
  | 'banh-keo'
  | 'do-uong'
  | 'gia-vi'
  | 'thu-cong'
  | 'dong-goi'

// Ảnh nằm bên phải dải tiêu đề, mép trái mờ dần vào nền xanh. Thẻ bọc ngoài phải có relative và overflow-hidden.
export default function BannerImage({ name }: { name: BannerName }) {
  return (
    <>
      <img
        src={`/banners/trang/${name}.jpg`}
        alt=""
        className="absolute inset-y-0 right-0 h-full w-auto max-w-none mask-l-from-60% mask-l-to-100%"
      />
      {/* Màn hình hẹp thì chữ nằm đè lên ảnh, nên phủ thêm lớp xanh cho dễ đọc. */}
      <div className="absolute inset-0 bg-linear-to-r from-brand from-50% to-transparent sm:from-35% lg:hidden" />
    </>
  )
}
