import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from '../../app/navigation'
import type { SearchType } from '../../lib/api'
import { SEARCH_MAX_LENGTH, SEARCH_MIN_LENGTH, normalizeSearchText, searchPath } from './searchQuery'

interface SearchBoxProps {
  /** Keyword shown on load, e.g. the current query on the results page. */
  initialQuery?: string
  /** Kept when searching again from the results page. */
  type?: SearchType
  /** Floating over the map (layout B): no border, with the float shadow. */
  floating?: boolean
  className?: string
}

/**
 * Search field (UI Specification 1.0, §4.1, §4.5; layout B): a magnifier
 * button and the input in one 44px box. Submitting opens `/search?q=`.
 */
export function SearchBox({ initialQuery = '', type = 'all', floating = false, className = '' }: SearchBoxProps) {
  const navigate = useNavigate()
  const id = useId()
  const [text, setText] = useState(initialQuery)
  const [tooShort, setTooShort] = useState(false)
  const inputId = `${id}-input`
  const hintId = `${id}-hint`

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

  const box = floating ? 'border-0 shadow-float' : 'border border-line-strong'

  return (
    <form role="search" onSubmit={onSubmit} className={`relative min-w-0 ${className}`}>
      <div
        className={`flex h-11 w-full min-w-0 items-center rounded-[10px] bg-surface-raised text-ink-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${box}`}
      >
        <button
          type="submit"
          aria-label="Tìm"
          className="flex size-11 shrink-0 items-center justify-center rounded-l-[10px] text-ink-muted hover:text-primary focus-visible:outline-none"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>
        <label htmlFor={inputId} className="sr-only">
          Tìm địa điểm, bài viết
        </label>
        <input
          id={inputId}
          type="search"
          value={text}
          maxLength={SEARCH_MAX_LENGTH}
          onChange={(event) => {
            setText(event.target.value)
            if (tooShort) setTooShort(false)
          }}
          placeholder="Tìm địa điểm hoặc bài viết…"
          aria-invalid={tooShort || undefined}
          aria-describedby={tooShort ? hintId : undefined}
          className="h-full w-full min-w-0 rounded-r-[10px] bg-transparent pr-3 text-[15px] text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      {tooShort && (
        <p
          id={hintId}
          role="alert"
          className="absolute top-full left-0 z-10 mt-1 rounded-[6px] bg-surface-raised px-2 py-1 text-xs text-danger shadow-float"
        >
          Nhập ít nhất {SEARCH_MIN_LENGTH} ký tự.
        </p>
      )}
    </form>
  )
}
