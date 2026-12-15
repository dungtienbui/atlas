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
  'flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-800'

/** "Đổi khu vực" button and region list in the Explore panel (UI Spec §4.1, Work Item 00027). */
export function RegionPicker({ currentSlug, regions, isPending, error, onRetry, onSelect }: RegionPickerProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()

  const choose = (slug: string | null) => {
    setOpen(false)
    onSelect(slug)
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
      >
        Đổi khu vực
      </button>

      {open && (
        <div id={listId} className="mt-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {isPending && <p className="p-3 text-sm text-slate-600">Đang tải danh sách khu vực…</p>}
          {error && !regions && (
            <div role="alert" className="flex items-center justify-between gap-2 p-2 text-sm text-red-800">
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
                className={`${optionClass} ${currentSlug === null ? 'font-semibold text-emerald-800' : 'text-slate-800'}`}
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
                    currentSlug === region.slug ? 'font-semibold text-emerald-800' : 'text-slate-800'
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
