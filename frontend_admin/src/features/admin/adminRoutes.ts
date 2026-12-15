/**
 * CMS routes under `/admin` (Work Item 00006). `id: null` is the "new" form.
 */
export type AdminRoute =
  | { kind: 'places' }
  | { kind: 'place'; id: number | null }
  | { kind: 'articles'; placeId: number | null }
  | { kind: 'article'; id: number | null; placeId: number | null }
  | { kind: 'sources' }
  | { kind: 'media' }
  | { kind: 'not-found' }

const EDIT_PATH = /^\/admin\/(places|articles)\/(new|\d+)$/

function positiveInt(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null
  const n = Number(value)
  return n > 0 ? n : null
}

export function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

export function parseAdminRoute(pathname: string, search = ''): AdminRoute {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const placeId = positiveInt(new URLSearchParams(search).get('place'))

  switch (path) {
    case '/admin':
    case '/admin/places':
      return { kind: 'places' }
    case '/admin/articles':
      return { kind: 'articles', placeId }
    case '/admin/sources':
      return { kind: 'sources' }
    case '/admin/media':
      return { kind: 'media' }
  }

  const match = EDIT_PATH.exec(path)
  if (match) {
    const id = match[2] === 'new' ? null : positiveInt(match[2])
    if (match[2] !== 'new' && id === null) return { kind: 'not-found' }
    return match[1] === 'places' ? { kind: 'place', id } : { kind: 'article', id, placeId }
  }
  return { kind: 'not-found' }
}

export const adminPaths = {
  places: () => '/admin/places',
  place: (id: number | 'new') => `/admin/places/${id}`,
  articles: (placeId?: number) => (placeId ? `/admin/articles?place=${placeId}` : '/admin/articles'),
  article: (id: number | 'new', placeId?: number) =>
    id === 'new' && placeId ? `/admin/articles/new?place=${placeId}` : `/admin/articles/${id}`,
  sources: () => '/admin/sources',
  media: () => '/admin/media',
}
