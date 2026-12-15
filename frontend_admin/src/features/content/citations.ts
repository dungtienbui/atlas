import type { Source } from '../../lib/api'

/** Fragment id of a source in the article's source list. */
export function sourceAnchorId(index: number): string {
  return `nguon-${index + 1}`
}

const CITATION = /\[@(\d+)(?:,\s*([^\]]*))?\]/g
const CITATION_HREF = /^#nguon-(\d+)$/

/**
 * Turns citations `[@{source_id}]` and `[@{source_id}, {locator}]` into
 * Markdown links to the numbered source list (Content Model Spec 1.0, D2;
 * OpenAPI `ArticleDetail.content`). Numbers follow the order of `sources`.
 * Citations to a source the article does not list are left as text.
 * Fenced code blocks and inline code are left unchanged.
 */
export function linkCitations(markdown: string, sources: Source[]): string {
  const indexById = new Map(sources.map((source, index) => [source.id, index]))

  const replace = (text: string) =>
    text.replace(CITATION, (whole, id: string, locator: string | undefined) => {
      const index = indexById.get(Number(id))
      if (index === undefined) return whole
      const title = locator?.trim() ? ` "${locator.trim().replace(/["\\]/g, '\\$&')}"` : ''
      return `[${index + 1}](#${sourceAnchorId(index)}${title})`
    })

  // Odd parts are code: fenced blocks (``` or ~~~) and inline code spans.
  return markdown
    .split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[^\n]*$|`[^`\n]+`)/m)
    .map((part, i) => (i % 2 === 1 ? part : replace(part)))
    .join('')
}

/** Citation number of an in-article link made by `linkCitations`, or null for other links. */
export function citationNumber(href: string | undefined): number | null {
  const match = href ? CITATION_HREF.exec(href) : null
  return match ? Number(match[1]) : null
}

const MEDIA_URL = /^media:(\d+)$/

/** Media id of an inline image reference `media:{media_id}`, or null. */
export function mediaId(src: string | undefined): number | null {
  const match = src ? MEDIA_URL.exec(src) : null
  return match ? Number(match[1]) : null
}
