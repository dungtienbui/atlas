import type { SearchType } from '../../lib/api'

/** Search route state, read from `/search?q=&type=&page=` (UI Specification 1.0, §2, §4.5). */
export interface SearchQuery {
  q: string
  type: SearchType
  page: number
}

const SEARCH_TYPES: readonly SearchType[] = ['all', 'place', 'article']

/** Bounds of `q` in the API contract (GET /api/v1/search). */
export const SEARCH_MIN_LENGTH = 2
export const SEARCH_MAX_LENGTH = 100

export const SEARCH_PER_PAGE = 12

export function normalizeSearchText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, SEARCH_MAX_LENGTH)
}

export function parseSearchQuery(search: string): SearchQuery {
  const params = new URLSearchParams(search)
  const type = params.get('type') as SearchType | null
  const page = Number.parseInt(params.get('page') ?? '', 10)
  return {
    q: normalizeSearchText(params.get('q') ?? ''),
    type: type && SEARCH_TYPES.includes(type) ? type : 'all',
    page: Number.isFinite(page) && page > 0 ? page : 1,
  }
}

export function searchPath({ q, type = 'all', page = 1 }: { q: string; type?: SearchType; page?: number }): string {
  const params = new URLSearchParams({ q: normalizeSearchText(q) })
  if (type !== 'all') params.set('type', type)
  if (page > 1) params.set('page', String(page))
  return `/search?${params.toString()}`
}
