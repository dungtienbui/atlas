import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { AppLink } from '../../app/AppLink'
import { adminApi, type PublishStatus } from '../../lib/adminApi'
import { ARTICLE_TYPE_LABEL } from '../content/contentUtils'
import { adminPaths } from './adminRoutes'
import { useAllPlaces } from './lookups'
import { ListFilters } from './PlacesPage'
import { BUTTON, formatDateTime } from './styles'
import { ErrorBanner, PageTitle, Pager, StatusBadge } from './ui'

export function ArticlesPage({ placeId }: { placeId: number | null }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<PublishStatus | ''>('')
  const [page, setPage] = useState(1)
  const params = {
    q: q.trim() || undefined,
    status: status || undefined,
    place_id: placeId ?? undefined,
    page,
    per_page: 20,
  }
  const articles = useQuery({
    queryKey: ['admin', 'articles', 'list', params],
    queryFn: ({ signal }) => adminApi.listArticles(params, signal),
    placeholderData: keepPreviousData,
  })
  const places = useAllPlaces()
  const placeName = new Map(places.data?.map((p) => [p.id, p.name]))

  return (
    <>
      <PageTitle
        actions={
          <AppLink href={adminPaths.article('new', placeId ?? undefined)} className={BUTTON.primary}>
            + Thêm bài viết
          </AppLink>
        }
      >
        Bài viết{placeId && placeName.get(placeId) ? `: ${placeName.get(placeId)}` : ''}
      </PageTitle>
      {placeId && (
        <AppLink href={adminPaths.articles()} className="text-sm text-emerald-800 hover:underline">
          ← Mọi địa điểm
        </AppLink>
      )}
      <ListFilters
        q={q}
        status={status}
        onQ={(v) => (setQ(v), setPage(1))}
        onStatus={(v) => (setStatus(v), setPage(1))}
        placeholder="Tìm theo tiêu đề…"
      />
      <ErrorBanner error={articles.error} />
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-3 py-2">Tiêu đề</th>
              <th className="px-3 py-2">Loại</th>
              <th className="px-3 py-2">Địa điểm</th>
              <th className="px-3 py-2">Trạng thái</th>
              <th className="px-3 py-2">Cập nhật</th>
            </tr>
          </thead>
          <tbody>
            {articles.data?.data.map((article) => (
              <tr key={article.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <AppLink href={adminPaths.article(article.id)} className="font-medium text-emerald-800 hover:underline">
                    {article.title}
                  </AppLink>
                </td>
                <td className="px-3 py-2">{ARTICLE_TYPE_LABEL[article.article_type]}</td>
                <td className="px-3 py-2">{placeName.get(article.place_id) ?? `#${article.place_id}`}</td>
                <td className="px-3 py-2">
                  <StatusBadge status={article.status} />
                </td>
                <td className="px-3 py-2 text-slate-600">{formatDateTime(article.updated_at)}</td>
              </tr>
            ))}
            {articles.data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-600">
                  Chưa có bài viết nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {articles.isPending && <p className="text-sm text-slate-600">Đang tải…</p>}
      {articles.data && <Pager page={page} lastPage={articles.data.meta.last_page} onPage={setPage} />}
    </>
  )
}
