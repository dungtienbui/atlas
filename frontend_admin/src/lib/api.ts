/**
 * Shared API types and errors for the CMS. The public API client lives in
 * `frontend_client/src/lib/api.ts`; this file copies only what the CMS needs
 * (OpenAPI schemas in docs/api/openapi.yaml). Keep both in sync.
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

export type ArticleType = 'overview' | 'detail'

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
