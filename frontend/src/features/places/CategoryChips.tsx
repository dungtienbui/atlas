import type { CategoryRef } from '../../lib/api'

interface CategoryChipsProps {
  /** Undefined while loading or when the categories could not be loaded. */
  categories: CategoryRef[] | undefined
  /** Selected category slug; null for "Tất cả". */
  selected: string | null
  onSelect: (slug: string | null) => void
}

const CHIP =
  'h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
const CHIP_ON = `${CHIP} border-primary bg-primary text-on-primary`
const CHIP_OFF = `${CHIP} border-line-strong bg-surface-raised text-ink hover:bg-surface`

/**
 * Category filter chips of the Explore panel (UI Specification 1.0, §4.1):
 * "Tất cả" by default; picking a chip filters the list and the markers.
 * Without categories only "Tất cả" is shown.
 */
export function CategoryChips({ categories, selected, onSelect }: CategoryChipsProps) {
  return (
    <div role="group" aria-label="Lọc theo danh mục" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-0.5">
      <button type="button" aria-pressed={selected === null} onClick={() => onSelect(null)} className={selected === null ? CHIP_ON : CHIP_OFF}>
        Tất cả
      </button>
      {categories?.map((category) => {
        const on = category.slug === selected
        return (
          <button
            key={category.slug}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(on ? null : category.slug)}
            className={on ? CHIP_ON : CHIP_OFF}
          >
            {category.name}
          </button>
        )
      })}
    </div>
  )
}
