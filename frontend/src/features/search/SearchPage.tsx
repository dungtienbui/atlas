import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AppLink } from '../../app/AppLink'
import { articlePath, placePath } from '../../app/routes'
import { ApiError, search, type SearchResult, type SearchType } from '../../lib/api'
import { SearchBox } from './SearchBox'
import { SEARCH_MIN_LENGTH, SEARCH_PER_PAGE, searchPath, type SearchQuery } from './searchQuery'

const TABS: { type: SearchType; label: string }[] = [
  { type: 'all', label: 'Tất cả' },
  { type: 'place', label: 'Địa điểm' },
  { type: 'article', label: 'Bài viết' },
]

const RESULT_TYPE_LABEL = { place: 'Địa điểm', article: 'Bài viết' } as const

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800'

const PAGE_LINK = `inline-flex min-h-11 items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`

/**
 * Search results, `/search?q=&type=all|place|article` (UI Specification 1.0, §4.5;
 * Work Item 00028). Each result links to its place or article page (AC06).
 */
export function SearchPage({ q, type, page }: SearchQuery) {
  const enabled = q.length >= SEARCH_MIN_LENGTH
  const query = useQuery({
    queryKey: ['search', { q, type, page }],
    queryFn: ({ signal }) => search({ q, type, page, perPage: SEARCH_PER_PAGE }, signal),
    enabled,
    placeholderData: keepPreviousData,
    // Validation errors and rate limits do not go away on an immediate retry.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && (error.status === 422 || error.status === 429)) && failureCount < 2,
  })

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="sticky top-0 z-[1100] flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4 lg:px-6">
        <AppLink href="/" className={`shrink-0 rounded text-xl font-bold tracking-tight text-slate-900 ${FOCUS_RING}`}>
          Atlas
        </AppLink>
        <SearchBox key={`${q}|${type}`} initialQuery={q} type={type} className="w-full max-w-xl" />
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900">
          {enabled ? <>Kết quả tìm kiếm cho “{q}”</> : 'Tìm kiếm'}
        </h1>

        {enabled && (
          <nav aria-label="Lọc theo loại kết quả" className="flex gap-2 border-b border-slate-200">
            {TABS.map((tab) => {
              const current = tab.type === type
              return (
                <AppLink
                  key={tab.type}
                  href={searchPath({ q, type: tab.type })}
                  aria-current={current ? 'page' : undefined}
                  className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-medium ${FOCUS_RING} ${
                    current ? 'border-emerald-800 text-emerald-900' : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </AppLink>
              )
            })}
          </nav>
        )}

        {!enabled ? (
          <p className="text-sm text-slate-600">
            Nhập ít nhất {SEARCH_MIN_LENGTH} ký tự để tìm địa điểm và bài viết. Có thể gõ không dấu, ví dụ “ben thanh”.
          </p>
        ) : query.isPending ? (
          <ResultsSkeleton />
        ) : query.isError ? (
          <SearchError error={query.error} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
        ) : query.data.data.length === 0 ? (
          <EmptyResults q={q} type={type} />
        ) : (
          <>
            <p className="text-sm text-slate-600" aria-live="polite">
              {query.data.meta.total} kết quả
            </p>
            <ul className={`flex flex-col gap-3 ${query.isFetching ? 'opacity-60' : ''}`}>
              {query.data.data.map((result) => (
                <li key={`${result.type}:${result.slug}`}>
                  <ResultCard result={result} />
                </li>
              ))}
            </ul>
            <ResultsPagination q={q} type={type} page={page} lastPage={query.data.meta.last_page} />
          </>
        )}
      </main>
    </div>
  )
}

function ResultCard({ result }: { result: SearchResult }) {
  const href = result.type === 'place' ? placePath(result.slug) : articlePath(result.slug)
  return (
    <AppLink
      href={href}
      className={`flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-800 ${FOCUS_RING}`}
    >
      <span className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">
        {RESULT_TYPE_LABEL[result.type]}
      </span>
      <span className="text-base font-semibold text-slate-900">{result.title}</span>
      {result.snippet && <span className="line-clamp-3 text-sm text-slate-600">{result.snippet}</span>}
    </AppLink>
  )
}

function EmptyResults({ q, type }: { q: string; type: SearchType }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl bg-white p-6">
      <p className="text-base text-slate-900">Không tìm thấy kết quả cho “{q}”.</p>
      {type !== 'all' ? (
        <AppLink href={searchPath({ q })} className={PAGE_LINK}>
          Xóa bộ lọc, tìm trong tất cả
        </AppLink>
      ) : (
        <p className="text-sm text-slate-600">Thử từ khóa ngắn hơn hoặc kiểm tra chính tả.</p>
      )}
    </div>
  )
}

function SearchError({ error, isRetrying, onRetry }: { error: Error; isRetrying: boolean; onRetry: () => void }) {
  const message =
    error instanceof ApiError && error.status === 429
      ? 'Bạn tìm kiếm quá nhanh. Vui lòng đợi một chút rồi thử lại.'
      : `Không tải được kết quả tìm kiếm. ${error.message}`
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-xl bg-red-50 p-4">
      <p className="text-sm text-red-800">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className={`inline-flex min-h-11 items-center rounded-md bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 ${FOCUS_RING}`}
      >
        {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
      </button>
    </div>
  )
}

function ResultsSkeleton() {
  return (
    <ul role="status" aria-label="Đang tìm kiếm" className="flex flex-col gap-3">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="flex flex-col gap-2 rounded-xl bg-white p-4">
          <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        </li>
      ))}
    </ul>
  )
}

function ResultsPagination({ q, type, page, lastPage }: SearchQuery & { lastPage: number }) {
  if (lastPage <= 1) return null
  return (
    <nav aria-label="Phân trang kết quả tìm kiếm" className="flex items-center justify-between gap-2 pt-2">
      {page > 1 ? (
        <AppLink href={searchPath({ q, type, page: page - 1 })} className={PAGE_LINK}>
          Trước
        </AppLink>
      ) : (
        <span />
      )}
      <span className="text-sm text-slate-600">
        Trang {Math.min(page, lastPage)} / {lastPage}
      </span>
      {page < lastPage ? (
        <AppLink href={searchPath({ q, type, page: page + 1 })} className={PAGE_LINK}>
          Sau
        </AppLink>
      ) : (
        <span />
      )}
    </nav>
  )
}
