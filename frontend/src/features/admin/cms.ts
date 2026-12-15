import type { Source } from '../../lib/api'
import type { AdminMedia, ArticleInput } from '../../lib/adminApi'

/**
 * Kebab-case slug without Vietnamese diacritics (Content Model Spec 1.0, D4),
 * e.g. "Dinh Độc Lập" → "dinh-doc-lap".
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const CITATION = /\[@(\d+)(?:\s*,[^\]]*)?\]/g
const MEDIA_REFERENCE = /!\[[^\]]*\]\(\s*media:(\d+)\s*(?:"[^"]*")?\s*\)/g

function uniqueIds(content: string, pattern: RegExp): number[] {
  return [...new Set([...content.matchAll(pattern)].map((match) => Number(match[1])))]
}

/** Source ids cited with `[@id]`, in order of first citation. */
export function citedSourceIds(content: string): number[] {
  return uniqueIds(content, CITATION)
}

/** Media ids referenced as `![alt](media:id)`. */
export function referencedMediaIds(content: string): number[] {
  return uniqueIds(content, MEDIA_REFERENCE)
}

/**
 * Sources in citation order, as the backend returns them (Content Model Spec 1.0, D2):
 * cited sources by first citation, then uncited ones by title.
 */
export function sourcesInCitationOrder<T extends Source>(content: string, sources: T[]): T[] {
  const rank = new Map(citedSourceIds(content).map((id, index) => [id, index]))
  const cited = sources.filter((s) => rank.has(s.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
  const uncited = sources
    .filter((s) => !rank.has(s.id))
    .sort((a, b) => a.title.localeCompare(b.title, 'vi', { sensitivity: 'base', numeric: true }))
  return [...cited, ...uncited]
}

function isLicensed(media: Pick<AdminMedia, 'credit' | 'license'> | undefined): boolean {
  return Boolean(media?.credit?.trim() && media.license?.trim())
}

/**
 * Publish conditions of an article (Content Model Spec 1.0, §4), checked in
 * the browser so the editor sees what is missing before pressing "Xuất bản".
 * The backend checks the same rules and stays the authority.
 */
export function articlePublishIssues(input: ArticleInput, mediaById: Map<number, AdminMedia>): string[] {
  const issues: string[] = []
  const content = input.content ?? ''
  if (!input.excerpt?.trim()) issues.push('Thiếu tóm tắt (excerpt).')
  if (!content.trim()) issues.push('Thiếu nội dung.')
  if (input.source_ids.length === 0) issues.push('Cần ít nhất 1 nguồn.')
  if (input.cover_media_id !== null && !isLicensed(mediaById.get(input.cover_media_id))) {
    issues.push('Ảnh bìa thiếu credit hoặc license.')
  }
  for (const item of input.media) {
    if (!isLicensed(mediaById.get(item.media_id))) issues.push(`Ảnh #${item.media_id} thiếu credit hoặc license.`)
  }
  const inline = new Set(input.media.filter((m) => m.role === 'inline').map((m) => m.media_id))
  for (const id of referencedMediaIds(content)) {
    if (!inline.has(id)) issues.push(`media:${id} chưa được gắn vào bài với vai trò inline.`)
  }
  const sources = new Set(input.source_ids)
  for (const id of citedSourceIds(content)) {
    if (!sources.has(id)) issues.push(`Trích dẫn [@${id}] không thuộc nguồn của bài.`)
  }
  return issues
}

export function mediaLabel(media: AdminMedia): string {
  const licensed = media.credit?.trim() && media.license?.trim()
  return `#${media.id} · ${media.alt_text || media.original_name}${licensed ? '' : ' (thiếu credit/license)'}`
}

export const STATUS_LABEL = { draft: 'Bản nháp', published: 'Đã xuất bản' } as const
