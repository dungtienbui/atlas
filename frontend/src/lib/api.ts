/**
 * Central API client. UI code calls the typed functions here instead of
 * using fetch directly (Architecture Specification v1.0, section 7.2).
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

/** Error body returned by the Laravel API (OpenAPI schema `Error`). */
export interface ApiErrorBody {
  message: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody | null

  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.message ?? `Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    method: 'GET',
    headers: { Accept: 'application/json', ...init?.headers },
  })

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, body as ApiErrorBody | null)
  }

  return body as T
}

/** Response of GET /api/v1/health (OpenAPI operationId `getHealth`). */
export interface HealthResponse {
  data: {
    status: 'ok'
    database: 'ok'
  }
}

export function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiGet<HealthResponse>('/health', { signal })
}

/** Pagination envelope (OpenAPI schema `PaginatedEnvelope`). */
export interface Paginated<T> {
  data: T[]
  meta: {
    current_page: number
    per_page: number
    last_page: number
    total: number
  }
  links?: {
    first?: string | null
    last?: string | null
    prev?: string | null
    next?: string | null
  }
}

/** OpenAPI schema `Image`. */
export interface ApiImage {
  url: string
  alt_text: string | null
  width?: number | null
  height?: number | null
  credit: string
  license: string
  source_url?: string | null
}

/** OpenAPI schema `CategoryRef`. */
export interface CategoryRef {
  slug: string
  name: string
}

/** OpenAPI schema `PlaceSummary`: fields for map markers and the explore list. */
export interface PlaceSummary {
  slug: string
  name: string
  short_description: string
  coordinates: { latitude: number; longitude: number }
  cover: ApiImage | null
  categories: CategoryRef[]
}

export interface ListPlacesParams {
  region?: string
  category?: string
  /** "south,west,north,east" in decimal degrees. */
  bbox?: string
  page?: number
  perPage?: number
}

/** Builds the query string for GET /api/v1/places, leaving out unset values. */
export function buildPlacesQuery(params: ListPlacesParams): string {
  const query = new URLSearchParams()
  if (params.region) query.set('region', params.region)
  if (params.category) query.set('category', params.category)
  if (params.bbox) query.set('bbox', params.bbox)
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.perPage !== undefined) query.set('per_page', String(params.perPage))
  const text = query.toString()
  return text ? `?${text}` : ''
}

/** GET /api/v1/places (OpenAPI operationId `listPlaces`). Only published places are returned. */
export function listPlaces(params: ListPlacesParams, signal?: AbortSignal): Promise<Paginated<PlaceSummary>> {
  return apiGet<Paginated<PlaceSummary>>(`/places${buildPlacesQuery(params)}`, { signal })
}

/** OpenAPI schema `Category`. */
export interface Category extends CategoryRef {
  applies_to: 'place' | 'article' | 'both'
}

/**
 * GET /api/v1/categories (OpenAPI operationId `listCategories`), not paginated.
 * `appliesTo: 'place'` also returns categories that apply to both.
 */
export function listCategories(
  params: { appliesTo?: 'place' | 'article' } = {},
  signal?: AbortSignal,
): Promise<{ data: Category[] }> {
  const query = params.appliesTo ? `?applies_to=${params.appliesTo}` : ''
  return apiGet<{ data: Category[] }>(`/categories${query}`, { signal })
}

/** OpenAPI schema `Region`. */
export interface Region {
  slug: string
  name: string
  level: 'country' | 'province' | 'district'
  parent_slug: string | null
  center: { latitude: number; longitude: number }
  default_zoom: number
}

/** GET /api/v1/regions/{slug} (OpenAPI operationId `getRegion`). */
export function getRegion(slug: string, signal?: AbortSignal): Promise<{ data: Region }> {
  return apiGet<{ data: Region }>(`/regions/${encodeURIComponent(slug)}`, { signal })
}

/** GET /api/v1/regions/{slug}/children (OpenAPI operationId `listRegionChildren`). */
export function listRegionChildren(
  slug: string,
  params: { page?: number; perPage?: number } = {},
  signal?: AbortSignal,
): Promise<Paginated<Region>> {
  const query = new URLSearchParams()
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.perPage !== undefined) query.set('per_page', String(params.perPage))
  const text = query.toString()
  return apiGet<Paginated<Region>>(`/regions/${encodeURIComponent(slug)}/children${text ? `?${text}` : ''}`, {
    signal,
  })
}

/** OpenAPI schema `RegionRef`. */
export interface RegionRef {
  slug: string
  name: string
}

/** OpenAPI schema `PlaceDetail`. */
export interface PlaceDetail extends PlaceSummary {
  address: string | null
  region: RegionRef
  published_at: string
  /** Slug of the published overview article, if any. */
  overview_slug: string | null
}

/** GET /api/v1/places/{slug} (OpenAPI operationId `getPlace`). Draft places return 404. */
export function getPlace(slug: string, signal?: AbortSignal): Promise<{ data: PlaceDetail }> {
  return apiGet<{ data: PlaceDetail }>(`/places/${encodeURIComponent(slug)}`, { signal })
}

export type ArticleType = 'overview' | 'detail'

/** OpenAPI schema `ArticleSummary`. */
export interface ArticleSummary {
  slug: string
  title: string
  article_type: ArticleType
  excerpt: string
  cover: ApiImage | null
  published_at: string
}

export interface ListPlaceArticlesParams {
  type?: ArticleType
  page?: number
  perPage?: number
}

/** GET /api/v1/places/{slug}/articles (OpenAPI operationId `listPlaceArticles`). */
export function listPlaceArticles(
  slug: string,
  params: ListPlaceArticlesParams,
  signal?: AbortSignal,
): Promise<Paginated<ArticleSummary>> {
  const query = new URLSearchParams()
  if (params.type) query.set('type', params.type)
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.perPage !== undefined) query.set('per_page', String(params.perPage))
  const text = query.toString()
  return apiGet<Paginated<ArticleSummary>>(`/places/${encodeURIComponent(slug)}/articles${text ? `?${text}` : ''}`, {
    signal,
  })
}

/** OpenAPI schema `ArticleMedia`. */
export interface ArticleMedia extends ApiImage {
  /** Resolves `media:{media_id}` image references in article content. */
  media_id: number
  role: 'gallery' | 'inline'
  position: number
  caption?: string | null
}

/** OpenAPI schema `Source`. */
export interface Source {
  /** Citations in article content reference it as `[@{id}]`. */
  id: number
  title: string
  source_type: 'website' | 'book' | 'article' | 'journal' | 'other'
  url?: string | null
  publisher?: string | null
  published_at?: string | null
}

/** OpenAPI schema `ArticleDetail`. */
export interface ArticleDetail extends ArticleSummary {
  /** Markdown, rendered without raw HTML. */
  content: string
  place: { slug: string; name: string }
  categories: CategoryRef[]
  /** Citation order: a source's citation number is its 1-based index here. */
  sources: Source[]
  media: ArticleMedia[]
}

/** GET /api/v1/articles/{slug} (OpenAPI operationId `getArticle`). Draft articles return 404. */
export function getArticle(slug: string, signal?: AbortSignal): Promise<{ data: ArticleDetail }> {
  return apiGet<{ data: ArticleDetail }>(`/articles/${encodeURIComponent(slug)}`, { signal })
}

/** `type` filter of GET /api/v1/search. */
export type SearchType = 'all' | 'place' | 'article'

/** OpenAPI schema `SearchResult`. */
export interface SearchResult {
  type: 'place' | 'article'
  slug: string
  title: string
  /** Plain-text excerpt around the match. */
  snippet: string
  /** For articles, the slug of the parent place. */
  place_slug?: string | null
}

export interface SearchParams {
  q: string
  type?: SearchType
  page?: number
  perPage?: number
}

/** GET /api/v1/search (OpenAPI operationId `search`). Published places and articles only. */
export function search(params: SearchParams, signal?: AbortSignal): Promise<Paginated<SearchResult>> {
  const query = new URLSearchParams({ q: params.q })
  if (params.type && params.type !== 'all') query.set('type', params.type)
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.perPage !== undefined) query.set('per_page', String(params.perPage))
  return apiGet<Paginated<SearchResult>>(`/search?${query.toString()}`, { signal })
}
