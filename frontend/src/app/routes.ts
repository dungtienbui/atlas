import { isAdminPath, parseAdminRoute, type AdminRoute } from '../features/admin/adminRoutes'
import { parseExploreRoute, type ExploreRoute } from '../features/regions/route'
import { parseSearchQuery, type SearchQuery } from '../features/search/searchQuery'

/**
 * Public routes (UI Specification 1.0, §2). Explore routes come from
 * `features/regions/route.ts`; Work Item 00010 adds the place and article pages;
 * Work Item 00006 adds the CMS under `/admin` (`features/admin/adminRoutes.ts`).
 */
export type AppRoute =
  | Exclude<ExploreRoute, { kind: 'not-found' }>
  | { kind: 'place'; slug: string }
  | { kind: 'article'; slug: string }
  | ({ kind: 'search' } & SearchQuery)
  | { kind: 'admin'; admin: AdminRoute }
  | { kind: 'not-found' }

const CONTENT_PATH = /^\/(places|articles)\/([^/]+)\/?$/

export function parseAppRoute(pathname: string, search = ''): AppRoute {
  if (isAdminPath(pathname)) {
    return { kind: 'admin', admin: parseAdminRoute(pathname, search) }
  }
  if (pathname === '/search' || pathname === '/search/') {
    return { kind: 'search', ...parseSearchQuery(search) }
  }
  const match = CONTENT_PATH.exec(pathname)
  if (match) {
    try {
      const slug = decodeURIComponent(match[2])
      return match[1] === 'places' ? { kind: 'place', slug } : { kind: 'article', slug }
    } catch {
      return { kind: 'not-found' }
    }
  }
  return parseExploreRoute(pathname)
}

export function placePath(slug: string): string {
  return `/places/${encodeURIComponent(slug)}`
}

export function articlePath(slug: string): string {
  return `/articles/${encodeURIComponent(slug)}`
}
