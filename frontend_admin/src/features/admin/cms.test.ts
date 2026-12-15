import { describe, expect, it } from 'vitest'
import type { Source } from '../../lib/api'
import type { AdminMedia, ArticleInput } from '../../lib/adminApi'
import { adminPaths, parseAdminRoute } from './adminRoutes'
import { articlePublishIssues, citedSourceIds, referencedMediaIds, slugify, sourcesInCitationOrder } from './cms'

describe('slugify', () => {
  it('removes Vietnamese diacritics and joins words with dashes', () => {
    expect(slugify('Dinh Độc Lập')).toBe('dinh-doc-lap')
    expect(slugify('  Chùa Ngọc Hoàng (Phước Hải Tự) ')).toBe('chua-ngoc-hoang-phuoc-hai-tu')
    expect(slugify('Đường 30/4')).toBe('duong-30-4')
  })
})

describe('content references', () => {
  const content = 'A [@3]. B [@1, tr. 45]. C [@3]. ![x](media:12) ![y](media:7 "t") `[@9]`'

  it('finds citations in order of first use', () => {
    expect(citedSourceIds(content)).toEqual([3, 1, 9])
  })

  it('finds inline media references', () => {
    expect(referencedMediaIds(content)).toEqual([12, 7])
  })

  it('orders sources like the backend: cited first, then by title', () => {
    const source = (id: number, title: string): Source => ({ id, title, source_type: 'book' })
    const ordered = sourcesInCitationOrder('[@3] [@1]', [source(1, 'B'), source(2, 'Z'), source(3, 'C'), source(4, 'a')])
    expect(ordered.map((s) => s.id)).toEqual([3, 1, 4, 2])
  })
})

describe('articlePublishIssues', () => {
  const media = (id: number, licensed = true) =>
    [id, { id, credit: licensed ? 'A' : null, license: licensed ? 'CC0' : null } as AdminMedia] as const
  const base: ArticleInput = {
    place_id: 1,
    cover_media_id: null,
    title: 'T',
    slug: 't',
    article_type: 'detail',
    excerpt: 'Tóm tắt',
    content: 'Nội dung [@5] ![m](media:2)',
    category_ids: [],
    source_ids: [5],
    media: [{ media_id: 2, role: 'inline', position: 0, caption: null }],
  }

  it('accepts a publishable article', () => {
    expect(articlePublishIssues(base, new Map([media(2)]))).toEqual([])
  })

  it('lists every missing condition', () => {
    const issues = articlePublishIssues(
      { ...base, excerpt: ' ', source_ids: [], cover_media_id: 9, media: [{ ...base.media[0], role: 'gallery' }] },
      new Map([media(2, false), media(9, false)]),
    )
    expect(issues).toEqual([
      'Thiếu tóm tắt (excerpt).',
      'Cần ít nhất 1 nguồn.',
      'Ảnh bìa thiếu credit hoặc license.',
      'Ảnh #2 thiếu credit hoặc license.',
      'media:2 chưa được gắn vào bài với vai trò inline.',
      'Trích dẫn [@5] không thuộc nguồn của bài.',
    ])
  })
})

describe('parseAdminRoute', () => {
  it('parses lists and edit forms', () => {
    expect(parseAdminRoute('/admin')).toEqual({ kind: 'places' })
    expect(parseAdminRoute('/admin/places/')).toEqual({ kind: 'places' })
    expect(parseAdminRoute('/admin/places/new')).toEqual({ kind: 'place', id: null })
    expect(parseAdminRoute('/admin/places/12')).toEqual({ kind: 'place', id: 12 })
    expect(parseAdminRoute('/admin/articles', '?place=4')).toEqual({ kind: 'articles', placeId: 4 })
    expect(parseAdminRoute('/admin/articles/new', '?place=4')).toEqual({ kind: 'article', id: null, placeId: 4 })
    expect(parseAdminRoute('/admin/media')).toEqual({ kind: 'media' })
    expect(parseAdminRoute('/admin/places/0')).toEqual({ kind: 'not-found' })
    expect(parseAdminRoute('/admin/users')).toEqual({ kind: 'not-found' })
  })

  it('builds paths that parse back', () => {
    expect(parseAdminRoute(adminPaths.article('new', 4).split('?')[0], '?place=4')).toEqual({
      kind: 'article',
      id: null,
      placeId: 4,
    })
  })
})

describe('suggestArticleSlug', async () => {
  const { suggestArticleSlug } = await import('./templates')
  it('follows D4', () => {
    expect(suggestArticleSlug('overview', 'dinh-doc-lap', 'x')).toBe('dinh-doc-lap-tong-quan')
    expect(suggestArticleSlug('detail', 'dinh-doc-lap', 'kien-truc')).toBe('dinh-doc-lap-kien-truc')
  })
})
