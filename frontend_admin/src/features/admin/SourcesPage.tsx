import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import type { Source } from '../../lib/api'
import { adminApi, fieldErrors, type AdminSource, type SourceInput } from '../../lib/adminApi'
import { BUTTON } from './styles'
import { ErrorBanner, Field, INPUT, PageTitle, Pager } from './ui'
import { useAdminMutation } from './useContentActions'

const SOURCE_TYPES: { value: Source['source_type']; label: string }[] = [
  { value: 'website', label: 'Website' },
  { value: 'book', label: 'Sách' },
  { value: 'article', label: 'Bài báo' },
  { value: 'journal', label: 'Tạp chí' },
  { value: 'other', label: 'Khác' },
]

const EMPTY: SourceInput = { title: '', source_type: 'website', url: '', publisher: '', published_at: '' }

/** Reference sources: list, create, edit, delete (blocked while attached to an article). */
export function SourcesPage() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<AdminSource | 'new' | null>(null)
  const params = { q: q.trim() || undefined, page, per_page: 20 }
  const sources = useQuery({
    queryKey: ['admin', 'sources', 'list', params],
    queryFn: ({ signal }) => adminApi.listSources(params, signal),
    placeholderData: keepPreviousData,
  })
  const remove = useAdminMutation((id: number) => adminApi.deleteSource(id))

  return (
    <>
      <PageTitle
        actions={
          <button type="button" className={BUTTON.primary} onClick={() => setEditing('new')}>
            + Thêm nguồn
          </button>
        }
      >
        Nguồn tham khảo
      </PageTitle>
      {editing && (
        <SourceForm key={editing === 'new' ? 'new' : editing.id} source={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
      )}
      <input
        type="search"
        aria-label="Tìm nguồn"
        placeholder="Tìm theo tiêu đề…"
        className={`${INPUT} max-w-xs`}
        value={q}
        onChange={(e) => (setQ(e.target.value), setPage(1))}
      />
      <ErrorBanner error={sources.error ?? remove.error} />
      <ul className="flex flex-col divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {sources.data?.data.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
            <code className="text-xs text-slate-500">[@{s.id}]</code>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900">{s.title}</p>
              <p className="truncate text-slate-600">
                {SOURCE_TYPES.find((t) => t.value === s.source_type)?.label}
                {s.publisher && ` · ${s.publisher}`}
                {s.published_at && ` · ${s.published_at}`}
                {s.url && (
                  <>
                    {' · '}
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">
                      {s.url}
                    </a>
                  </>
                )}
              </p>
            </div>
            <button type="button" className={BUTTON.secondary} onClick={() => setEditing(s)}>
              Sửa
            </button>
            <button
              type="button"
              className={BUTTON.danger}
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Xóa nguồn "${s.title}"? Không xóa được khi bài viết còn dùng.`)) remove.mutate(s.id)
              }}
            >
              Xóa
            </button>
          </li>
        ))}
        {sources.data?.data.length === 0 && <li className="px-3 py-6 text-center text-sm text-slate-600">Chưa có nguồn nào.</li>}
      </ul>
      {sources.data && <Pager page={page} lastPage={sources.data.meta.last_page} onPage={setPage} />}
    </>
  )
}

function SourceForm({ source, onDone }: { source: AdminSource | null; onDone: () => void }) {
  const [state, setState] = useState<SourceInput>(() =>
    source
      ? { title: source.title, source_type: source.source_type, url: source.url ?? '', publisher: source.publisher ?? '', published_at: source.published_at ?? '' }
      : EMPTY,
  )
  const save = useAdminMutation(
    (input: SourceInput) => (source ? adminApi.updateSource(source.id, input) : adminApi.createSource(input)),
    onDone,
  )
  const errors = fieldErrors(save.error)
  const set = (patch: Partial<SourceInput>) => setState((s) => ({ ...s, ...patch }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate({
      title: state.title.trim(),
      source_type: state.source_type,
      url: state.url?.trim() || null,
      publisher: state.publisher?.trim() || null,
      published_at: state.published_at || null,
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-emerald-200 bg-white p-4 md:grid-cols-2">
      <h2 className="text-lg font-semibold md:col-span-2">{source ? `Sửa nguồn [@${source.id}]` : 'Thêm nguồn'}</h2>
      <Field label="Tiêu đề" htmlFor="source-title" errors={errors.title}>
        <input id="source-title" required maxLength={255} className={INPUT} value={state.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="Loại" htmlFor="source-type" errors={errors.source_type}>
        <select id="source-type" className={INPUT} value={state.source_type} onChange={(e) => set({ source_type: e.target.value as Source['source_type'] })}>
          {SOURCE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="URL" htmlFor="source-url" errors={errors.url} hint="Bắt buộc với website.">
        <input
          id="source-url"
          type="url"
          required={state.source_type === 'website'}
          maxLength={2048}
          className={INPUT}
          value={state.url ?? ''}
          onChange={(e) => set({ url: e.target.value })}
        />
      </Field>
      <Field label="Nhà xuất bản / đơn vị" htmlFor="source-publisher" errors={errors.publisher}>
        <input id="source-publisher" maxLength={255} className={INPUT} value={state.publisher ?? ''} onChange={(e) => set({ publisher: e.target.value })} />
      </Field>
      <Field label="Ngày xuất bản" htmlFor="source-date" errors={errors.published_at}>
        <input id="source-date" type="date" className={INPUT} value={state.published_at ?? ''} onChange={(e) => set({ published_at: e.target.value })} />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className={BUTTON.primary} disabled={save.isPending}>
          {save.isPending ? 'Đang lưu…' : 'Lưu'}
        </button>
        <button type="button" className={BUTTON.secondary} onClick={onDone}>
          Hủy
        </button>
      </div>
      <div className="md:col-span-2">
        <ErrorBanner error={save.error} shownFields={['title', 'source_type', 'url', 'publisher', 'published_at']} />
      </div>
    </form>
  )
}
