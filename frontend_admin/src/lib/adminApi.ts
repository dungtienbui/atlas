/**
 * CMS admin API client (docs/api/openapi.yaml, tags "Admin *"). Requests use the
 * Laravel Sanctum SPA session: cookies are sent with `credentials: 'include'`
 * and state-changing requests carry the `X-XSRF-TOKEN` header read from the
 * `XSRF-TOKEN` cookie set by `GET /sanctum/csrf-cookie`.
 */
import { API_BASE_URL, ApiError, type ApiErrorBody, type ArticleType, type Paginated, type Source } from './api'

/** Backend origin: the API base without its `/api/v1` suffix. */
export function backendOrigin(apiBaseUrl: string = API_BASE_URL): string {
  return apiBaseUrl.replace(/\/api\/v\d+$/, '')
}

/** Value of a cookie, URL-decoded, or null. */
export function readCookie(name: string, cookie: string = document.cookie): string | null {
  for (const part of cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

async function ensureCsrfCookie(force = false): Promise<void> {
  if (!force && readCookie('XSRF-TOKEN')) return
  await fetch(`${backendOrigin()}/sanctum/csrf-cookie`, { credentials: 'include', headers: { Accept: 'application/json' } })
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

async function send(method: Method, path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  if (method !== 'GET') {
    const token = readCookie('XSRF-TOKEN')
    if (token) headers['X-XSRF-TOKEN'] = token
  }
  return fetch(`${API_BASE_URL}${path}`, { method, headers, body: payload, credentials: 'include', signal })
}

export async function adminRequest<T>(method: Method, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  if (method !== 'GET') await ensureCsrfCookie()
  let response = await send(method, path, body, signal)
  // 419: the CSRF token expired; get a fresh one and retry once.
  if (response.status === 419) {
    await ensureCsrfCookie(true)
    response = await send(method, path, body, signal)
  }
  if (response.status === 204) return undefined as T
  const json: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, json as ApiErrorBody | null)
  return json as T
}

export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

/** Field errors of a 422 response, or an empty object. */
export function fieldErrors(error: unknown): Record<string, string[]> {
  return error instanceof ApiError && error.status === 422 ? (error.body?.errors ?? {}) : {}
}

export type PublishStatus = 'draft' | 'published'

/** OpenAPI schema `AdminUser`. */
export interface AdminUser {
  id: number
  name: string
  email: string
}

export interface AuditFields {
  created_at: string
  updated_at: string
}

/** Response of GET /api/v1/admin/regions. */
export interface AdminRegion {
  id: number
  parent_id: number | null
  name: string
  slug: string
  level: 'country' | 'province' | 'district'
}

/** OpenAPI schema `AdminCategory`. */
export interface AdminCategory extends AuditFields {
  id: number
  slug: string
  name: string
  applies_to: 'place' | 'article' | 'both'
}

/** OpenAPI schema `PlaceInput`. */
export interface PlaceInput {
  region_id: number
  cover_media_id: number | null
  name: string
  slug: string
  short_description: string
  address: string | null
  latitude: number
  longitude: number
  category_ids: number[]
}

/** OpenAPI schema `AdminPlace`. */
export interface AdminPlace extends PlaceInput, AuditFields {
  id: number
  status: PublishStatus
  published_at: string | null
}

/** OpenAPI schema `ArticleMediaInput`. */
export interface ArticleMediaInput {
  media_id: number
  role: 'gallery' | 'inline'
  position: number
  caption: string | null
}

/** OpenAPI schema `ArticleInput`. */
export interface ArticleInput {
  place_id: number
  cover_media_id: number | null
  title: string
  slug: string
  article_type: ArticleType
  excerpt: string | null
  content: string | null
  category_ids: number[]
  source_ids: number[]
  media: ArticleMediaInput[]
}

/** OpenAPI schema `AdminArticle`. */
export interface AdminArticle extends ArticleInput, AuditFields {
  id: number
  status: PublishStatus
  published_at: string | null
}

/** OpenAPI schema `SourceInput`. */
export type SourceInput = Omit<Source, 'id'>

/** OpenAPI schema `AdminSource`. */
export interface AdminSource extends Source, AuditFields {}

/** OpenAPI schema `MediaMetadataInput`. */
export interface MediaMetadataInput {
  alt_text: string | null
  credit: string | null
  license: string | null
  source_url: string | null
}

/** OpenAPI schema `AdminMedia`. */
export interface AdminMedia extends MediaMetadataInput, AuditFields {
  id: number
  url: string
  original_name: string
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp'
  size: number
  width: number | null
  height: number | null
}

export interface AdminListParams {
  status?: PublishStatus
  q?: string
  place_id?: number
  type?: ArticleType
  page?: number
  per_page?: number
}

/** Query string for admin lists, leaving out empty values. */
export function buildAdminQuery(params: AdminListParams): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

type Data<T> = { data: T }

export const adminApi = {
  login: (email: string, password: string) =>
    adminRequest<Data<AdminUser>>('POST', '/admin/auth/login', { email, password }),
  logout: () => adminRequest<void>('POST', '/admin/auth/logout'),
  me: (signal?: AbortSignal) => adminRequest<Data<AdminUser>>('GET', '/admin/auth/me', undefined, signal),

  regions: (signal?: AbortSignal) => adminRequest<Data<AdminRegion[]>>('GET', '/admin/regions', undefined, signal),
  categories: (signal?: AbortSignal) =>
    adminRequest<Data<AdminCategory[]>>('GET', '/admin/categories', undefined, signal),

  listPlaces: (params: AdminListParams, signal?: AbortSignal) =>
    adminRequest<Paginated<AdminPlace>>('GET', `/admin/places${buildAdminQuery(params)}`, undefined, signal),
  getPlace: (id: number, signal?: AbortSignal) =>
    adminRequest<Data<AdminPlace>>('GET', `/admin/places/${id}`, undefined, signal),
  createPlace: (input: PlaceInput) => adminRequest<Data<AdminPlace>>('POST', '/admin/places', input),
  updatePlace: (id: number, input: PlaceInput) => adminRequest<Data<AdminPlace>>('PUT', `/admin/places/${id}`, input),
  deletePlace: (id: number) => adminRequest<void>('DELETE', `/admin/places/${id}`),
  publishPlace: (id: number) => adminRequest<Data<AdminPlace>>('POST', `/admin/places/${id}/publish`),
  unpublishPlace: (id: number) => adminRequest<Data<AdminPlace>>('POST', `/admin/places/${id}/unpublish`),

  listArticles: (params: AdminListParams, signal?: AbortSignal) =>
    adminRequest<Paginated<AdminArticle>>('GET', `/admin/articles${buildAdminQuery(params)}`, undefined, signal),
  getArticle: (id: number, signal?: AbortSignal) =>
    adminRequest<Data<AdminArticle>>('GET', `/admin/articles/${id}`, undefined, signal),
  createArticle: (input: ArticleInput) => adminRequest<Data<AdminArticle>>('POST', '/admin/articles', input),
  updateArticle: (id: number, input: ArticleInput) =>
    adminRequest<Data<AdminArticle>>('PUT', `/admin/articles/${id}`, input),
  deleteArticle: (id: number) => adminRequest<void>('DELETE', `/admin/articles/${id}`),
  publishArticle: (id: number) => adminRequest<Data<AdminArticle>>('POST', `/admin/articles/${id}/publish`),
  unpublishArticle: (id: number) => adminRequest<Data<AdminArticle>>('POST', `/admin/articles/${id}/unpublish`),

  listSources: (params: AdminListParams, signal?: AbortSignal) =>
    adminRequest<Paginated<AdminSource>>('GET', `/admin/sources${buildAdminQuery(params)}`, undefined, signal),
  createSource: (input: SourceInput) => adminRequest<Data<AdminSource>>('POST', '/admin/sources', input),
  updateSource: (id: number, input: SourceInput) =>
    adminRequest<Data<AdminSource>>('PUT', `/admin/sources/${id}`, input),
  deleteSource: (id: number) => adminRequest<void>('DELETE', `/admin/sources/${id}`),

  listMedia: (params: AdminListParams, signal?: AbortSignal) =>
    adminRequest<Paginated<AdminMedia>>('GET', `/admin/media${buildAdminQuery(params)}`, undefined, signal),
  uploadMedia: (form: FormData) => adminRequest<Data<AdminMedia>>('POST', '/admin/media', form),
  updateMedia: (id: number, input: Partial<MediaMetadataInput>) =>
    adminRequest<Data<AdminMedia>>('PUT', `/admin/media/${id}`, input),
  deleteMedia: (id: number) => adminRequest<void>('DELETE', `/admin/media/${id}`),
}

/** Loads every page of a paginated admin list (the MVP CMS has at most a few hundred rows). */
export async function fetchAllPages<T>(
  load: (params: AdminListParams, signal?: AbortSignal) => Promise<Paginated<T>>,
  signal?: AbortSignal,
  maxPages = 20,
): Promise<T[]> {
  const items: T[] = []
  for (let page = 1; page <= maxPages; page++) {
    const result = await load({ page, per_page: 50 }, signal)
    items.push(...result.data)
    if (page >= result.meta.last_page) break
  }
  return items
}
