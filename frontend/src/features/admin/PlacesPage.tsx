import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { AppLink } from '../../app/AppLink'
import { adminApi, type PublishStatus } from '../../lib/adminApi'
import { adminPaths } from './adminRoutes'
import { BUTTON, formatDateTime } from './styles'
import { ErrorBanner, INPUT, PageTitle, Pager, StatusBadge } from './ui'

export function ListFilters({
  q,
  status,
  onQ,
  onStatus,
  placeholder,
}: {
  q: string
  status: PublishStatus | ''
  onQ: (q: string) => void
  onStatus: (status: PublishStatus | '') => void
  placeholder: string
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <input
        type="search"
        aria-label="Tìm theo tên"
        placeholder={placeholder}
        className={`${INPUT} max-w-xs`}
        value={q}
        onChange={(e) => onQ(e.target.value)}
      />
      <select
        aria-label="Trạng thái"
        className={`${INPUT} max-w-[12rem]`}
        value={status}
        onChange={(e) => onStatus(e.target.value as PublishStatus | '')}
      >
        <option value="">Mọi trạng thái</option>
        <option value="draft">Bản nháp</option>
        <option value="published">Đã xuất bản</option>
      </select>
    </div>
  )
}

export function PlacesPage() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<PublishStatus | ''>('')
  const [page, setPage] = useState(1)
  const params = { q: q.trim() || undefined, status: status || undefined, page, per_page: 20 }
  const places = useQuery({
    queryKey: ['admin', 'places', 'list', params],
    queryFn: ({ signal }) => adminApi.listPlaces(params, signal),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageTitle
        actions={
          <AppLink href={adminPaths.place('new')} className={BUTTON.primary}>
            + Thêm địa điểm
          </AppLink>
        }
      >
        Địa điểm
      </PageTitle>
      <ListFilters
        q={q}
        status={status}
        onQ={(v) => (setQ(v), setPage(1))}
        onStatus={(v) => (setStatus(v), setPage(1))}
        placeholder="Tìm địa điểm…"
      />
      <ErrorBanner error={places.error} />
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-3 py-2">Tên</th>
              <th className="px-3 py-2">Slug</th>
              <th className="px-3 py-2">Trạng thái</th>
              <th className="px-3 py-2">Cập nhật</th>
              <th className="px-3 py-2">Bài viết</th>
            </tr>
          </thead>
          <tbody>
            {places.data?.data.map((place) => (
              <tr key={place.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <AppLink href={adminPaths.place(place.id)} className="font-medium text-emerald-800 hover:underline">
                    {place.name}
                  </AppLink>
                </td>
                <td className="px-3 py-2 font-mono text-xs text-slate-600">{place.slug}</td>
                <td className="px-3 py-2">
                  <StatusBadge status={place.status} />
                </td>
                <td className="px-3 py-2 text-slate-600">{formatDateTime(place.updated_at)}</td>
                <td className="px-3 py-2">
                  <AppLink href={adminPaths.articles(place.id)} className="text-emerald-800 hover:underline">
                    Xem bài
                  </AppLink>
                </td>
              </tr>
            ))}
            {places.data?.data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-600">
                  Chưa có địa điểm nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {places.isPending && <p className="text-sm text-slate-600">Đang tải…</p>}
      {places.data && <Pager page={page} lastPage={places.data.meta.last_page} onPage={setPage} />}
    </>
  )
}
