import { AppLink } from '../../app/AppLink'
import { SearchBox } from '../search/SearchBox'
import { isNotFound } from './contentUtils'

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

/** Skeleton of a content page (UI Specification 1.0, §5). */
export function ContentSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      <div className="aspect-[16/7] w-full animate-pulse rounded-xl bg-surface-sunken" />
      <div className="h-8 w-2/3 animate-pulse rounded bg-surface-sunken" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-surface-sunken" />
      <div className="h-4 w-full animate-pulse rounded bg-surface-sunken" />
      <div className="h-4 w-5/6 animate-pulse rounded bg-surface-sunken" />
    </div>
  )
}

interface ContentErrorProps {
  error: Error
  /** "địa điểm" or "bài viết". */
  noun: string
  isRetrying: boolean
  onRetry: () => void
}

/** 404 (draft or unknown slug) or a load error with "Thử lại" (UI Specification 1.0, §5). */
export function ContentError({ error, noun, isRetrying, onRetry }: ContentErrorProps) {
  if (isNotFound(error)) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-ink">Không tìm thấy {noun}</h1>
        <p className="text-sm text-ink-muted">Nội dung không tồn tại hoặc chưa được xuất bản.</p>
        <AppLink href="/" className={PRIMARY_BUTTON}>
          Về trang khám phá
        </AppLink>
      </div>
    )
  }

  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-xl bg-danger-tint p-4">
      <p className="text-sm text-danger">
        Không tải được {noun}. {error.message}
      </p>
      <button type="button" onClick={onRetry} disabled={isRetrying} className={PRIMARY_BUTTON}>
        {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
      </button>
    </div>
  )
}

/** Header shared by the content pages: the Atlas logo links back to Explore. */
export function ContentHeader() {
  return (
    <header className="sticky top-0 z-[1100] flex h-16 shrink-0 items-center gap-4 border-b border-line bg-surface-raised px-4 lg:px-6">
      <AppLink
        href="/"
        className="shrink-0 rounded text-[22px] font-extrabold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Atlas
      </AppLink>
      <SearchBox className="w-full max-w-md" />
    </header>
  )
}
