/**
 * Explore routes (UI Specification 1.0, §2): `/` shows the whole of Vietnam and
 * `/explore/:regionSlug` shows one region (Work Item 00027).
 *
 * The app has two public routes for now, so they are read from
 * `window.location` here instead of adding a router dependency.
 */
export type ExploreRoute = { kind: 'country' } | { kind: 'region'; regionSlug: string } | { kind: 'not-found' }

const REGION_PATH = /^\/explore\/([^/]+)\/?$/

export function parseExploreRoute(pathname: string): ExploreRoute {
  if (pathname === '/' || pathname === '') {
    return { kind: 'country' }
  }
  const match = REGION_PATH.exec(pathname)
  if (match) {
    try {
      return { kind: 'region', regionSlug: decodeURIComponent(match[1]) }
    } catch {
      return { kind: 'not-found' }
    }
  }
  return { kind: 'not-found' }
}

/** Path of the Explore page for a region, or of the whole of Vietnam when the slug is null. */
export function explorePath(regionSlug: string | null): string {
  return regionSlug ? `/explore/${encodeURIComponent(regionSlug)}` : '/'
}
