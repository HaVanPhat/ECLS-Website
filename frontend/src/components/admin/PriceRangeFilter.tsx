import type { SubmitEvent } from 'react'
import { useSearchParams } from 'react-router'

type PriceRangeFilterProps = {
  minPrice: string
  maxPrice: string
}

const inputClass = 'w-40 rounded-md border border-gray-300 bg-white px-3 py-2'

// Hai ô giá, được bỏ trống một đầu. Khoảng giá nằm trên địa chỉ giống các bộ lọc khác.
export default function PriceRangeFilter({ minPrice, maxPrice }: PriceRangeFilterProps) {
  const [searchParams, setSearchParams] = useSearchParams()

  function applyRange(newMinPrice: string, newMaxPrice: string) {
    const params = new URLSearchParams(searchParams)
    if (newMinPrice) params.set('minPrice', newMinPrice)
    else params.delete('minPrice')
    if (newMaxPrice) params.set('maxPrice', newMaxPrice)
    else params.delete('maxPrice')
    // Đổi giá thì xem lại từ trang 1.
    params.delete('page')
    setSearchParams(params)
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    applyRange(String(form.get('minPrice')), String(form.get('maxPrice')))
  }

  return (
    // Đổi key thì React tạo lại form, nhờ vậy bấm "Bỏ lọc giá" là hai ô cũng trống theo.
    <form key={`${minPrice}_${maxPrice}`} onSubmit={handleSubmit} className="mb-4 flex flex-wrap items-end gap-3">
      <label>
        <span className="mb-1 block text-sm">Giá từ (đ)</span>
        <input type="number" name="minPrice" defaultValue={minPrice} min={0} max={1_000_000_000} className={inputClass} />
      </label>
      <label>
        <span className="mb-1 block text-sm">Đến (đ)</span>
        <input type="number" name="maxPrice" defaultValue={maxPrice} min={0} max={1_000_000_000} className={inputClass} />
      </label>
      <button type="submit" className="cursor-pointer rounded-md border border-brand bg-brand px-4 py-2 text-white hover:bg-brand-dark">
        Lọc giá
      </button>
      {(minPrice || maxPrice) && (
        <button
          type="button"
          onClick={() => applyRange('', '')}
          className="cursor-pointer rounded-md border border-gray-300 bg-white px-4 py-2 hover:border-brand"
        >
          Bỏ lọc giá
        </button>
      )}
    </form>
  )
}
