import type { SubmitEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import Icon from './Icon.tsx'

export default function SearchBox() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  // Trang quản trị cũng dùng ?search= cho ô tìm riêng, nên chỉ lấy từ khóa khi đang ở trang sản phẩm.
  const currentSearch = pathname === '/products' ? (searchParams.get('search') ?? '') : ''

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Mặc định form sẽ tải lại cả trang, nên phải chặn lại.
    event.preventDefault()
    const keyword = String(new FormData(event.currentTarget).get('search')).trim()
    navigate(keyword ? `/products?${new URLSearchParams({ search: keyword })}` : '/products')
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="flex items-center rounded-full bg-white p-1 pl-5 text-gray-900 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white">
      {/* key đổi thì React tạo lại ô nhập, nhờ vậy chữ trong ô luôn khớp với địa chỉ. */}
      <input
        key={currentSearch}
        name="search"
        type="search"
        defaultValue={currentSearch}
        maxLength={200}
        placeholder="Tìm sản phẩm"
        aria-label="Tìm sản phẩm"
        className="min-w-0 flex-1 bg-transparent py-1.5 outline-none placeholder:text-gray-500"
      />
      <button type="submit" aria-label="Tìm" className="btn-primary p-2.5">
        <Icon name="search" className="size-5" />
      </button>
    </form>
  )
}
