import { ApiError } from '../../lib/api'

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

/** Do not retry a 404: drafts and unknown slugs will not appear on retry. */
export function retryUnlessNotFound(failureCount: number, error: Error): boolean {
  return !isNotFound(error) && failureCount < 3
}

const dateFormat = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date)
}

export const ARTICLE_TYPE_LABEL = { overview: 'Tổng quan', detail: 'Chuyên sâu' } as const

/** Detail articles loaded per "Xem thêm bài viết" page on the place page. */
export const DETAIL_ARTICLES_PER_PAGE = 6
