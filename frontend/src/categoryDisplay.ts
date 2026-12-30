import type { BannerName } from './components/BannerImage.tsx'
import type { IconName } from './components/Icon.tsx'
import type { Category } from './types.ts'

// Danh mục do nhân viên tạo nên web không biết trước tên. Tên chứa chữ nào thì dùng biểu tượng đó.
const iconRules: { keyword: string; icon: IconName }[] = [
  { keyword: 'bánh', icon: 'candy' },
  { keyword: 'đồ uống', icon: 'drink' },
  { keyword: 'gia vị', icon: 'spice' },
  { keyword: 'thủ công', icon: 'craft' },
  { keyword: 'mật ong', icon: 'honey' },
  { keyword: 'nông sản', icon: 'dried' },
  { keyword: 'chè', icon: 'tea' },
  { keyword: 'ngũ cốc', icon: 'cereal' },
]

export function getCategoryIcon(name: string): IconName {
  const lowerName = name.toLowerCase()
  // Không khớp chữ nào thì dùng hình gói hàng.
  return iconRules.find((rule) => lowerName.includes(rule.keyword))?.icon ?? 'package'
}

// Ảnh ở dải tiêu đề khi khách mở một danh mục, cũng tìm theo chữ trong tên.
const bannerRules: { keyword: string; image: BannerName }[] = [
  { keyword: 'bánh', image: 'banh-keo' },
  { keyword: 'đồ uống', image: 'do-uong' },
  { keyword: 'gia vị', image: 'gia-vi' },
  { keyword: 'thủ công', image: 'thu-cong' },
  { keyword: 'đóng gói', image: 'dong-goi' },
]

export function getCategoryBanner(name: string): BannerName {
  const lowerName = name.toLowerCase()
  // Danh mục chưa có ảnh riêng thì dùng ảnh chung của trang sản phẩm.
  return bannerRules.find((rule) => lowerName.includes(rule.keyword))?.image ?? 'san-pham'
}

// Bỏ đuôi "(mẫu)" cho menu gọn. Tên sản phẩm vẫn giữ đuôi này để khách biết là hàng mẫu.
export function getShortName(name: string) {
  return name.replace(/\s*\(mẫu\)$/, '')
}

// Tìm danh mục theo tên, bỏ qua đuôi "(mẫu)".
export function findCategories(categories: Category[], names: string[]) {
  return names.flatMap((name) => categories.find((category) => getShortName(category.name) === name) ?? [])
}

export function categoryUrl(categoryId: number) {
  return `/products?categoryId=${categoryId}`
}
