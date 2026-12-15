import { useState, type FormEvent } from 'react'
import { useNavigate } from '../../app/navigation'
import type { SearchType } from '../../lib/api'
import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH, normalizeSearchText, searchPath } from './searchQuery'

interface SearchBoxProps {
  /** Keyword shown on load, e.g. the current query on the results page. */
  initialQuery?: string
  /** Kept when searching again from the results page. */
  type?: SearchType
  className?: string
}

/** Header search field (UI Specification 1.0, §4.1, §4.5): submitting opens `/search?q=`. */
export function SearchBox({ initialQuery = '', type = 'all', className = '' }: SearchBoxProps) {
  const navigate = useNavigate()
  const [text, setText] = useState(initialQuery)
  const [tooShort, setTooShort] = useState(false)

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = normalizeSearchText(text)
    if (q.length < SEARCH_MIN_LENGTH) {
      setTooShort(true)
      return
    }
    setTooShort(false)
    navigate(searchPath({ q, type }))
  }

  return (
    <form role="search" onSubmit={onSubmit} className={`relative flex min-w-0 items-center ${className}`}>
      <label htmlFor="atlas-search" className="sr-only">
        Tìm địa điểm, bài viết
      </label>
      <input
        id="atlas-search"
        type="search"
        value={text}
        maxLength={SEARCH_MAX_LENGTH}
        onChange={(event) => {
          setText(event.target.value)
          if (tooShort) setTooShort(false)
        }}
        placeholder="Tìm địa điểm, bài viết…"
        aria-invalid={tooShort || undefined}
        aria-describedby={tooShort ? 'atlas-search-hint' : undefined}
        className="h-11 w-full min-w-0 rounded-l-md border border-r-0 border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
      />
      <button
        type="submit"
        className="h-11 shrink-0 rounded-r-md bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
      >
        Tìm
      </button>
      {tooShort && (
        <p
          id="atlas-search-hint"
          role="alert"
          className="absolute top-full left-0 mt-1 rounded bg-white px-2 py-1 text-xs text-red-700 shadow"
        >
          Nhập ít nhất {SEARCH_MIN_LENGTH} ký tự.
        </p>
      )}
    </form>
  )
}
