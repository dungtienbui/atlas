import { useEffect, useRef, useState } from 'react'
import { AppLink } from '../../app/AppLink'
import { placePath } from '../../app/routes'
import type { PlaceSummary } from '../../lib/api'
import { DESKTOP_MIN_WIDTH } from '../map/mapConfig'
import { shouldScrollList, type SelectionState } from './selection'

function PlaceThumbnail({ place }: { place: PlaceSummary }) {
  const [failed, setFailed] = useState(false)
  const cover = place.cover

  if (!cover || failed) {
    return <div className="h-[60px] w-[72px] shrink-0 rounded-[6px] bg-surface-sunken" aria-hidden="true" />
  }

  return (
    <img
      src={cover.url}
      alt={cover.alt_text ?? ''}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-[60px] w-[72px] shrink-0 rounded-[6px] bg-surface-sunken object-cover"
    />
  )
}

interface PlaceCardProps {
  place: PlaceSummary
  selected: boolean
  onSelect: (slug: string) => void
}

function PlaceCard({ place, selected, onSelect }: PlaceCardProps) {
  const category = place.categories[0]?.name

  return (
    <button
      type="button"
      data-place-slug={place.slug}
      aria-current={selected ? 'true' : undefined}
      onClick={() => onSelect(place.slug)}
      className={`flex min-h-11 w-full items-center gap-3 rounded-[10px] border p-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        selected
          ? 'border-primary bg-primary-tint shadow-[inset_0_0_0_1px_var(--color-primary)]'
          : 'border-line bg-surface-raised hover:bg-surface'
      }`}
    >
      <PlaceThumbnail place={place} />
      <span className="flex min-w-0 flex-col gap-0.5">
        {category && (
          <span className="truncate text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">{category}</span>
        )}
        <span className="truncate text-base font-semibold text-ink">{place.name}</span>
        <span className="truncate text-[13px] text-ink-muted">{place.short_description}</span>
      </span>
    </button>
  )
}

function SkeletonCards() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 p-2">
          <div className="h-[60px] w-[72px] shrink-0 animate-pulse rounded-[6px] bg-surface-sunken" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-surface-sunken" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-surface-sunken" />
            <div className="h-3 w-full animate-pulse rounded bg-surface-sunken" />
          </div>
        </li>
      ))}
    </ul>
  )
}

interface PaginationProps {
  page: number
  lastPage: number
  disabled: boolean
  onPageChange: (page: number) => void
  /** Button shown with the empty state, such as "Về TP. Hồ Chí Minh" (UI Spec §5). */
  emptyAction?: { label: string; onClick: () => void }
}

function Pagination({ page, lastPage, disabled, onPageChange }: PaginationProps) {
  if (lastPage <= 1) {
    return null
  }
  const buttonClass =
    'min-h-11 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

  return (
    <nav aria-label="Phân trang danh sách địa điểm" className="flex items-center justify-between gap-2 pt-2">
      <button type="button" className={buttonClass} disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>
        Trước
      </button>
      <span className="text-sm text-ink-muted">
        Trang {page} / {lastPage}
      </span>
      <button
        type="button"
        className={buttonClass}
        disabled={disabled || page >= lastPage}
        onClick={() => onPageChange(page + 1)}
      >
        Sau
      </button>
    </nav>
  )
}

export interface PlaceListProps {
  places: PlaceSummary[] | undefined
  page: number
  lastPage: number
  isPending: boolean
  isFetching: boolean
  error: Error | null
  selection: SelectionState
  onSelect: (slug: string) => void
  onRetry: () => void
  onPageChange: (page: number) => void
  /** Button shown with the empty state, such as "Về TP. Hồ Chí Minh" (UI Spec §5). */
  emptyAction?: { label: string; onClick: () => void }
}

/** Explore list with loading, empty and error states (UI Specification 1.0, §4.1 and §5). */
export function PlaceList({
  places,
  page,
  lastPage,
  isPending,
  isFetching,
  error,
  selection,
  onSelect,
  onRetry,
  onPageChange,
  emptyAction,
}: PlaceListProps) {
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    // A place picked on the map (or from the URL) is scrolled into view in the list.
    if (!shouldScrollList(selection) || !selection.slug) {
      return
    }
    const card = listRef.current?.querySelector<HTMLElement>(`[data-place-slug="${CSS.escape(selection.slug)}"]`)
    card?.scrollIntoView({
      block: window.innerWidth >= DESKTOP_MIN_WIDTH ? 'nearest' : 'start',
      behavior: 'smooth',
    })
  }, [selection, places])

  if (isPending) {
    return (
      <div role="status" aria-label="Đang tải danh sách địa điểm">
        <SkeletonCards />
      </div>
    )
  }

  if (error && !places) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 rounded-[10px] bg-danger-tint p-3">
        <p className="text-sm text-danger">Không tải được danh sách địa điểm. {error.message}</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          className="min-h-11 rounded-[10px] bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {isFetching ? 'Đang thử lại…' : 'Thử lại'}
        </button>
      </div>
    )
  }

  if (!places || places.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-[10px] bg-surface p-3">
        <p className="text-sm text-ink-soft">Chưa có địa điểm trong vùng này.</p>
        {emptyAction && (
          <button
            type="button"
            onClick={emptyAction.onClick}
            className="min-h-11 rounded-[10px] bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {emptyAction.label}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-[10px] bg-danger-tint p-2 text-sm text-danger">
          <span>Không tải được trang này.</span>
          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            className="min-h-11 rounded-[10px] px-3 font-semibold underline disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-primary"
          >
            Thử lại
          </button>
        </div>
      )}
      <ul ref={listRef} className="flex flex-col gap-2" aria-busy={isFetching}>
        {places.map((place) => (
          <li key={place.slug} className="flex flex-col">
            <PlaceCard place={place} selected={place.slug === selection.slug} onSelect={onSelect} />
            {place.slug === selection.slug && (
              <AppLink
                href={placePath(place.slug)}
                className="flex min-h-11 items-center self-end rounded px-2 text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Xem chi tiết →
              </AppLink>
            )}
          </li>
        ))}
      </ul>
      <Pagination page={page} lastPage={lastPage} disabled={isFetching} onPageChange={onPageChange} />
    </div>
  )
}
