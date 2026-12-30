import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { getCategories } from '../../api.ts'
import AdminFilter from '../../components/admin/AdminFilter.tsx'
import AdminPageHeader from '../../components/admin/AdminPageHeader.tsx'
import CategoryForm from '../../components/admin/CategoryForm.tsx'
import CategoryItem from '../../components/admin/CategoryItem.tsx'
import { toSearchText } from '../../searchText.ts'

export default function AdminCategoryPage() {
  // Mỗi lúc chỉ mở một form: 'new' là thêm mới, số là mã danh mục đang sửa, null là không mở.
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = toSearchText((searchParams.get('search') ?? '').trim())
  // API trả về hết danh mục trong một lần, nên lọc ngay trên trình duyệt, không cần gọi lại backend.
  const categories = categoriesQuery.data?.filter((category) => toSearchText(category.name).includes(keyword))

  const closeForm = () => setEditing(null)

  function openNewForm() {
    // Bỏ tìm kiếm, để danh mục vừa thêm không bị giấu vì tên không khớp từ khóa cũ.
    setSearchParams({})
    setEditing('new')
  }

  return (
    <>
      <title>Quản lý danh mục | ECLS</title>
      <AdminPageHeader title="Danh mục">
        {editing === 'new' ? (
          <CategoryForm onClose={closeForm} />
        ) : (
          <button
            type="button"
            onClick={openNewForm}
            className="cursor-pointer rounded-md bg-brand px-6 py-3 font-medium text-white hover:bg-brand-dark"
          >
            Thêm danh mục
          </button>
        )}
      </AdminPageHeader>

      <AdminFilter selects={[]} searchLabel="Tìm theo tên danh mục" />

      {categoriesQuery.isPending && <p>Đang tải danh mục...</p>}
      {categoriesQuery.isError && (
        <p role="alert" className="text-red-700">
          {categoriesQuery.error.message}
        </p>
      )}

      {categories?.length === 0 && <p>Không có danh mục nào phù hợp.</p>}

      {categories && (
        <ul className="space-y-3">
          {categories.map((category) =>
            editing === category.id ? (
              <li key={category.id}>
                <CategoryForm category={category} onClose={closeForm} />
              </li>
            ) : (
              <CategoryItem key={category.id} category={category} onEdit={() => setEditing(category.id)} />
            ),
          )}
        </ul>
      )}
    </>
  )
}
