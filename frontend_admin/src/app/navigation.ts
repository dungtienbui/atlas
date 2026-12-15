import { createContext, useCallback, useContext, useEffect, useState, type MouseEvent } from 'react'
import { parseAdminRoute } from '../features/admin/adminRoutes'

type Navigate = (path: string) => void

const NavigationContext = createContext<Navigate>((path) => {
  window.location.assign(path)
})

/**
 * Current route, kept in sync with the browser history. `navigate` pushes a
 * new entry so the back button returns to the previous page. The CMS has a
 * handful of routes under `/admin`, so they are read from `window.location`
 * instead of adding a router dependency.
 */
export function useAppRoute() {
  const [route, setRoute] = useState(() => parseAdminRoute(window.location.pathname, window.location.search))

  useEffect(() => {
    const onPopState = () => setRoute(parseAdminRoute(window.location.pathname, window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((path: string) => {
    const current = `${window.location.pathname}${window.location.search}`
    if (path !== current) {
      const previousPathname = window.location.pathname
      window.history.pushState(null, '', path)
      if (window.location.pathname !== previousPathname) {
        window.scrollTo(0, 0)
      }
    }
    setRoute(parseAdminRoute(window.location.pathname, window.location.search))
  }, [])

  return { route, navigate }
}

export const NavigationProvider = NavigationContext.Provider

export function useNavigate(): Navigate {
  return useContext(NavigationContext)
}

export function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}
