import { useId, useState } from 'react'
import type { Region } from '../../lib/api'

interface RegionPickerProps {
  /** Slug of the region being explored, or null for the whole of Vietnam. */
  currentSlug: string | null
  regions: Region[] | undefined
  isPending: boolean
  error: Error | null
  onRetry: () => void
  onSelect: (regionSlug: string | null) => void
}

const optionClass =
  'flex min-h-11 w-full items-center rounded-[10px] px-3 text-left text-sm hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary'

/** "Đổi khu vực" button and region list in the Explore panel (UI Spec §4.1, Work Item 00027). */
export function RegionPicker({ currentSlug, regions, isPending, error, onRetry, onSelect }: RegionPickerProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()

  const choose = (slug: string | null) => {
    setOpen(false)
    onSelect(slug)
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="min-h-11 rounded-[10px] px-2 text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Đổi khu vực
      </button>

      {open && (
        <div
          id={listId}
          className="absolute top-full right-0 z-20 mt-1 max-h-72 w-64 overflow-y-auto rounded-[10px] border border-line bg-surface-raised p-1 shadow-float"
        >
          {isPending && <p className="p-3 text-sm text-ink-muted">Đang tải danh sách khu vực…</p>}
          {error && !regions && (
            <div role="alert" className="flex items-center justify-between gap-2 p-2 text-sm text-danger">
              <span>Không tải được danh sách khu vực.</span>
              <button type="button" onClick={onRetry} className={`${optionClass} w-auto font-medium underline`}>
                Thử lại
              </button>
            </div>
          )}
          <ul aria-label="Khu vực">
            <li>
              <button
                type="button"
                aria-current={currentSlug === null ? 'true' : undefined}
                onClick={() => choose(null)}
                className={`${optionClass} ${currentSlug === null ? 'font-semibold text-primary' : 'text-ink'}`}
              >
                Toàn Việt Nam
              </button>
            </li>
            {regions?.map((region) => (
              <li key={region.slug}>
                <button
                  type="button"
                  aria-current={currentSlug === region.slug ? 'true' : undefined}
                  onClick={() => choose(region.slug)}
                  className={`${optionClass} ${
                    currentSlug === region.slug ? 'font-semibold text-primary' : 'text-ink'
                  }`}
                >
                  {region.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
