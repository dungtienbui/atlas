import { useCallback, useEffect, useState } from 'react'
import { parseExploreRoute } from './route'

/**
 * Current Explore route, kept in sync with the browser history. `navigate`
 * pushes a new entry so the back button returns to the previous region.
 */
export function useExploreRoute() {
  const [route, setRoute] = useState(() => parseExploreRoute(window.location.pathname))

  useEffect(() => {
    const onPopState = () => setRoute(parseExploreRoute(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((path: string) => {
    if (path !== `${window.location.pathname}${window.location.search}`) {
      window.history.pushState(null, '', path)
    }
    setRoute(parseExploreRoute(window.location.pathname))
  }, [])

  return { route, navigate }
}
