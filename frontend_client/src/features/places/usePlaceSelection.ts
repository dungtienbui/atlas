import { useCallback, useEffect, useReducer } from 'react'
import {
  initialSelection,
  readSelectedSlug,
  selectionReducer,
  withSelectedSlug,
  type SelectionSource,
} from './selection'

/**
 * Selected place shared by the map and the list, kept in `?place=:slug`.
 * The URL is replaced rather than pushed, so selecting places does not fill
 * the browser history.
 */
export function usePlaceSelection() {
  const [selection, dispatch] = useReducer(selectionReducer, window.location.search, initialSelection)

  useEffect(() => {
    const next = withSelectedSlug(window.location, selection.slug)
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (next !== current) {
      window.history.replaceState(window.history.state, '', next)
    }
  }, [selection.slug])

  useEffect(() => {
    // Back/forward to a URL with another ?place= selects that place.
    const onPopState = () => {
      const slug = readSelectedSlug(window.location.search)
      dispatch(slug ? { type: 'select', slug, source: 'url' } : { type: 'clear' })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const select = useCallback((slug: string, source: SelectionSource) => {
    dispatch({ type: 'select', slug, source })
  }, [])

  const clear = useCallback(() => {
    dispatch({ type: 'clear' })
  }, [])

  return { selection, select, clear }
}
