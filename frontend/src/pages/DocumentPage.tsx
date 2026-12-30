import { useQuery } from '@tanstack/react-query'
import { NavLink, useParams } from 'react-router'
import { getDocument, getDocuments } from '../api.ts'
import DocumentContent from '../components/DocumentContent.tsx'
import PageBanner from '../components/PageBanner.tsx'

// Tài liệu và chính sách. Chatbot cũng trả lời theo các tài liệu này, nên hai nơi luôn khớp nhau.
export default function DocumentPage() {
  const { slug } = useParams()
  const listQuery = useQuery({ queryKey: ['documents'], queryFn: getDocuments })
  const documentQuery = useQuery({
    queryKey: ['document', slug],
    queryFn: () => getDocument(slug!),
    // Chưa chọn tài liệu nào thì không gọi API.
    enabled: slug !== undefined,
  })
  const error = listQuery.error ?? documentQuery.error

  return (
    <>
      <title>{`${documentQuery.data?.title ?? 'Tài liệu và chính sách'} | ECLS`}</title>
      <PageBanner title="Tài liệu và chính sách" icon="document" image="danh-muc" />

      {error && (
        <p role="alert" className="mb-4 text-red-700">
          {error.message}
        </p>
      )}

      <div className="grid items-start gap-4 md:grid-cols-[17rem_1fr]">
        {listQuery.data && (
          <nav aria-label="Danh sách tài liệu" className="rounded-xl bg-white p-2 shadow-sm">
            {listQuery.data.map((document) => (
              <NavLink
                key={document.slug}
                to={`/documents/${document.slug}`}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2.5 ${isActive ? 'bg-brand-light font-semibold text-brand' : 'hover:bg-gray-100'}`
                }
              >
                {document.title}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="rounded-xl bg-white p-5 shadow-sm md:p-7">
          {slug === undefined && <p>Chọn một tài liệu trong danh sách để đọc.</p>}
          {slug !== undefined && documentQuery.isPending && <p>Đang tải tài liệu...</p>}
          {documentQuery.data && (
            <>
              <h2 className="mb-3 text-xl font-bold">{documentQuery.data.title}</h2>
              <DocumentContent content={documentQuery.data.content} />
            </>
          )}
          {documentQuery.isError && <p>Không mở được tài liệu này.</p>}
        </div>
      </div>
    </>
  )
}
