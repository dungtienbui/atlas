import { useQuery } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { AppLink } from '../../app/AppLink'
import { useNavigate } from '../../app/navigation'
import { articlePath } from '../../app/publicLinks'
import type { ArticleMedia, ArticleType } from '../../lib/api'
import {
  adminApi,
  fieldErrors,
  type AdminArticle,
  type AdminMedia,
  type AdminSource,
  type ArticleInput,
  type ArticleMediaInput,
} from '../../lib/adminApi'
import { ArticleMarkdown, SourceList } from '../content/ArticleMarkdown'
import { sourceAnchorId } from '../content/citations'
import { ARTICLE_TYPE_LABEL } from '../content/contentUtils'
import { CreditedImage } from '../content/CreditedImage'
import { adminPaths } from './adminRoutes'
import { articlePublishIssues, mediaLabel, slugify, sourcesInCitationOrder } from './cms'
import { useAllMedia, useAllPlaces, useAllSources, useCategories } from './lookups'
import { MediaSelect } from './MediaSelect'
import { ARTICLE_TEMPLATES, suggestArticleSlug } from './templates'
import { BUTTON, formatDateTime } from './styles'
import { ErrorBanner, Field, INPUT, PageTitle, StatusBadge } from './ui'
import { useAdminMutation } from './useContentActions'

const ARTICLE_FIELDS = ['place_id', 'cover_media_id', 'title', 'slug', 'article_type', 'excerpt', 'content', 'category_ids', 'source_ids', 'media']

/** Article form with live preview and publish checks (Work Item 00006). */
export function ArticleEditor({ id, initialPlaceId }: { id: number | null; initialPlaceId: number | null }) {
  const article = useQuery({
    queryKey: ['admin', 'articles', 'one', id],
    queryFn: ({ signal }) => adminApi.getArticle(id!, signal),
    enabled: id !== null,
  })

  if (id !== null && article.isPending) return <p className="text-sm text-slate-600">Đang tải…</p>
  // Only when nothing was loaded: a failed background refetch must not discard unsaved edits.
  if (id !== null && !article.data) return <ErrorBanner error={article.error} />

  return (
    <ArticleForm key={article.data?.data.id ?? 'new'} article={article.data?.data ?? null} initialPlaceId={initialPlaceId} />
  )
}

function emptyInput(placeId: number | null): ArticleInput {
  return {
    place_id: placeId ?? 0,
    cover_media_id: null,
    title: '',
    slug: '',
    article_type: 'detail',
    excerpt: '',
    content: ARTICLE_TEMPLATES.detail,
    category_ids: [],
    source_ids: [],
    media: [],
  }
}

function fromArticle(article: AdminArticle): ArticleInput {
  const { place_id, cover_media_id, title, slug, article_type, excerpt, content, category_ids, source_ids, media } = article
  return { place_id, cover_media_id, title, slug, article_type, excerpt, content, category_ids, source_ids, media }
}

/** ArticleMedia (public shape) for the preview, from the library and the article's pivot rows. */
function previewMedia(items: ArticleMediaInput[], byId: Map<number, AdminMedia>): ArticleMedia[] {
  return items.flatMap((item) => {
    const media = byId.get(item.media_id)
    if (!media) return []
    return [
      {
        ...item,
        url: media.url,
        alt_text: media.alt_text,
        width: media.width,
        height: media.height,
        credit: media.credit ?? '(thiếu credit)',
        license: media.license ?? '(thiếu license)',
        source_url: media.source_url,
      },
    ]
  })
}

function ArticleForm({ article, initialPlaceId }: { article: AdminArticle | null; initialPlaceId: number | null }) {
  const navigate = useNavigate()
  const [input, setInput] = useState<ArticleInput>(() => (article ? fromArticle(article) : emptyInput(initialPlaceId)))
  const [slugTouched, setSlugTouched] = useState(article !== null)
  const [tab, setTab] = useState<'edit' | 'preview'>('edit')
  const [sourceFilter, setSourceFilter] = useState('')
  const places = useAllPlaces()
  const categories = useCategories()
  const sources = useAllSources()
  const media = useAllMedia()
  const mediaById = useMemo(() => media.data?.byId ?? new Map<number, AdminMedia>(), [media.data])

  const save = useAdminMutation(
    (value: ArticleInput) => (article ? adminApi.updateArticle(article.id, value) : adminApi.createArticle(value)),
    (result) => {
      // The server normalises the input (sorted ids, empty text as null); keep the form in sync.
      if (article) setInput(fromArticle(result.data))
      else navigate(adminPaths.article(result.data.id))
    },
  )
  const publish = useAdminMutation(() =>
    article!.status === 'published' ? adminApi.unpublishArticle(article!.id) : adminApi.publishArticle(article!.id),
  )
  const remove = useAdminMutation(
    () => adminApi.deleteArticle(article!.id),
    () => navigate(adminPaths.articles(article!.place_id)),
    ['admin', 'articles', 'one', article?.id],
  )

  const errors = { ...fieldErrors(save.error), ...fieldErrors(publish.error) }
  const place = places.data?.find((p) => p.id === input.place_id)
  const issues = articlePublishIssues(input, mediaById)
  const savedInput = article ? JSON.stringify(fromArticle(article)) : null
  const dirty = savedInput !== JSON.stringify(input)

  const update = (patch: Partial<ArticleInput>) =>
    setInput((current) => {
      const next = { ...current, ...patch }
      if (!slugTouched) {
        const placeSlug = places.data?.find((p) => p.id === next.place_id)?.slug ?? ''
        next.slug = suggestArticleSlug(next.article_type, placeSlug, slugify(next.title))
      }
      return next
    })

  const setMediaItem = (index: number, patch: Partial<ArticleMediaInput>) =>
    update({ media: input.media.map((item, i) => (i === index ? { ...item, ...patch } : item)) })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate({ ...input, excerpt: input.excerpt?.trim() || null, content: input.content || null })
  }

  const selectedSources = (sources.data ?? []).filter((s) => input.source_ids.includes(s.id))
  const filteredSources = (sources.data ?? []).filter((s) =>
    s.title.toLowerCase().includes(sourceFilter.trim().toLowerCase()),
  )
  const articleCategories = categories.data?.data.filter((c) => c.applies_to !== 'place') ?? []

  return (
    <>
      <PageTitle
        actions={
          <>
            {article?.status === 'published' && place?.status === 'published' && (
              <a href={articlePath(article.slug)} target="_blank" rel="noreferrer" className={BUTTON.secondary}>
                Xem công khai
              </a>
            )}
            <button type="button" className={BUTTON.secondary} onClick={() => setTab(tab === 'edit' ? 'preview' : 'edit')}>
              {tab === 'edit' ? 'Xem trước' : 'Quay lại soạn'}
            </button>
          </>
        }
      >
        {article ? article.title : 'Thêm bài viết'}
      </PageTitle>

      {article && (
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={article.status} />
            <span className="text-slate-600">Xuất bản lần đầu: {formatDateTime(article.published_at)}</span>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                className={BUTTON.primary}
                disabled={publish.isPending || dirty || (article.status === 'draft' && issues.length > 0)}
                title={dirty ? 'Lưu thay đổi trước khi xuất bản' : undefined}
                onClick={() => publish.mutate(undefined)}
              >
                {article.status === 'published' ? 'Gỡ xuất bản' : 'Xuất bản'}
              </button>
              <button
                type="button"
                className={BUTTON.danger}
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`Xóa bài "${article.title}"?`)) remove.mutate(undefined)
                }}
              >
                Xóa
              </button>
            </div>
          </div>
          {article.status === 'published' && place?.status === 'draft' && (
            <p className="text-amber-800">Địa điểm đang là bản nháp: bài chỉ hiển thị công khai khi địa điểm được xuất bản.</p>
          )}
          {article.status === 'published' && (
            <p className="text-slate-600">Bài đang xuất bản: thay đổi khi lưu có hiệu lực ngay.</p>
          )}
          {dirty && <p className="text-slate-600">Có thay đổi chưa lưu.</p>}
        </div>
      )}

      <section aria-label="Điều kiện xuất bản" className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
        {issues.length === 0 ? (
          <p className="text-emerald-800">✓ Đủ điều kiện xuất bản.</p>
        ) : (
          <>
            <p className="font-medium text-slate-800">Chưa đủ điều kiện xuất bản:</p>
            <ul className="mt-1 list-disc pl-5 text-amber-900">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      <ErrorBanner error={publish.error ?? remove.error} shownFields={ARTICLE_FIELDS} />

      {tab === 'preview' ? (
        <ArticlePreview input={input} placeName={place?.name ?? ''} sources={selectedSources} mediaById={mediaById} />
      ) : (
        <form onSubmit={submit} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2">
          <Field label="Địa điểm" htmlFor="article-place" errors={errors.place_id}>
            <select
              id="article-place"
              required
              className={INPUT}
              value={input.place_id || ''}
              onChange={(e) => update({ place_id: Number(e.target.value) })}
            >
              <option value="">— Chọn địa điểm —</option>
              {places.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.status === 'draft' ? ' (nháp)' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Loại bài" htmlFor="article-type" errors={errors.article_type} hint="Mỗi địa điểm có tối đa 1 bài tổng quan.">
            <select
              id="article-type"
              className={INPUT}
              value={input.article_type}
              onChange={(e) => {
                const type = e.target.value as ArticleType
                const untouched = !input.content?.trim() || input.content === ARTICLE_TEMPLATES[input.article_type]
                update({ article_type: type, ...(untouched ? { content: ARTICLE_TEMPLATES[type] } : {}) })
              }}
            >
              <option value="overview">{ARTICLE_TYPE_LABEL.overview}</option>
              <option value="detail">{ARTICLE_TYPE_LABEL.detail}</option>
            </select>
          </Field>
          <Field
            label="Tiêu đề"
            htmlFor="article-title"
            errors={errors.title}
            hint={input.article_type === 'overview' ? 'Tổng quan: dùng tên địa điểm.' : `Chủ đề cụ thể, nên ≤ 80 ký tự (${input.title.length}).`}
          >
            <input id="article-title" required maxLength={255} className={INPUT} value={input.title} onChange={(e) => update({ title: e.target.value })} />
          </Field>
          <Field label="Slug" htmlFor="article-slug" errors={errors.slug} hint="Tổng quan: {place-slug}-tong-quan; chuyên sâu: {place-slug}-{chu-de}.">
            <input
              id="article-slug"
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              className={`${INPUT} font-mono`}
              value={input.slug}
              onChange={(e) => {
                setSlugTouched(true)
                setInput((s) => ({ ...s, slug: e.target.value }))
              }}
            />
          </Field>
          <div className="md:col-span-2">
            <Field
              label="Tóm tắt (excerpt)"
              htmlFor="article-excerpt"
              errors={errors.excerpt}
              hint={`Bắt buộc khi xuất bản. 120–200 ký tự, văn bản thường, không trích dẫn (${(input.excerpt ?? '').length}).`}
            >
              <textarea id="article-excerpt" rows={2} maxLength={255} className={INPUT} value={input.excerpt ?? ''} onChange={(e) => update({ excerpt: e.target.value })} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field
              label="Nội dung (Markdown)"
              htmlFor="article-content"
              errors={errors.content}
              hint={
                <>
                  Heading bắt đầu từ ##. Trích dẫn: <code>[@id]</code> hoặc <code>[@id, tr. 45]</code>. Ảnh trong bài: <code>![mô tả](media:id)</code>{' '}
                  (ảnh phải được gắn bên dưới với vai trò inline). Không dùng HTML.
                </>
              }
            >
              <textarea
                id="article-content"
                rows={20}
                className={`${INPUT} font-mono`}
                value={input.content ?? ''}
                onChange={(e) => update({ content: e.target.value })}
              />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Ảnh bìa" htmlFor="article-cover" errors={errors.cover_media_id}>
              <MediaSelect id="article-cover" value={input.cover_media_id} media={media.data?.items ?? []} onChange={(v) => update({ cover_media_id: v })} />
            </Field>
          </div>

          <fieldset className="md:col-span-2">
            <legend className="text-sm font-medium text-slate-800">Danh mục (khuyến nghị 1–2)</legend>
            <div className="mt-1 flex flex-wrap gap-3">
              {articleCategories.map((c) => (
                <label key={c.id} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={input.category_ids.includes(c.id)}
                    onChange={(e) =>
                      update({ category_ids: e.target.checked ? [...input.category_ids, c.id] : input.category_ids.filter((x) => x !== c.id) })
                    }
                  />
                  {c.name}
                </label>
              ))}
            </div>
            {errors.category_ids?.map((m) => <p key={m} className="text-xs text-red-700">{m}</p>)}
          </fieldset>

          <fieldset className="flex flex-col gap-2 md:col-span-2">
            <legend className="text-sm font-medium text-slate-800">Nguồn (ít nhất 1 khi xuất bản)</legend>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                aria-label="Lọc nguồn"
                placeholder="Lọc nguồn…"
                className={`${INPUT} max-w-xs`}
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
              />
              <AppLink href={adminPaths.sources()} className="text-sm text-emerald-800 hover:underline">
                Quản lý nguồn
              </AppLink>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-md border border-slate-200 p-2">
              {filteredSources.map((s) => (
                <label key={s.id} className="flex items-center gap-2 py-0.5 text-sm">
                  <input
                    type="checkbox"
                    checked={input.source_ids.includes(s.id)}
                    onChange={(e) =>
                      update({ source_ids: e.target.checked ? [...input.source_ids, s.id] : input.source_ids.filter((x) => x !== s.id) })
                    }
                  />
                  <code className="text-xs text-slate-500">[@{s.id}]</code>
                  {s.title}
                </label>
              ))}
              {filteredSources.length === 0 && <p className="text-sm text-slate-500">Không có nguồn.</p>}
            </div>
            {errors.source_ids?.map((m) => <p key={m} className="text-xs text-red-700">{m}</p>)}
          </fieldset>

          <fieldset className="flex flex-col gap-2 md:col-span-2">
            <legend className="text-sm font-medium text-slate-800">Ảnh trong bài (inline và gallery)</legend>
            {input.media.map((item, index) => {
              const m = mediaById.get(item.media_id)
              return (
                <div key={item.media_id} className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 p-2 text-sm">
                  {m && <img src={m.url} alt="" className="h-12 w-16 rounded object-cover" />}
                  <span className="min-w-40 flex-1">{m ? mediaLabel(m) : `#${item.media_id}`}</span>
                  <select
                    aria-label="Vai trò"
                    className={`${INPUT} w-28`}
                    value={item.role}
                    onChange={(e) => setMediaItem(index, { role: e.target.value as ArticleMediaInput['role'] })}
                  >
                    <option value="inline">inline</option>
                    <option value="gallery">gallery</option>
                  </select>
                  <input
                    aria-label="Thứ tự"
                    type="number"
                    min={0}
                    className={`${INPUT} w-20`}
                    value={item.position}
                    onChange={(e) => setMediaItem(index, { position: Math.max(0, Number(e.target.value) || 0) })}
                  />
                  <input
                    aria-label="Chú thích"
                    placeholder="Chú thích"
                    maxLength={255}
                    className={`${INPUT} flex-1`}
                    value={item.caption ?? ''}
                    onChange={(e) => setMediaItem(index, { caption: e.target.value || null })}
                  />
                  {item.role === 'inline' && <code className="text-xs text-slate-500">![…](media:{item.media_id})</code>}
                  <button type="button" className={BUTTON.danger} onClick={() => update({ media: input.media.filter((_, i) => i !== index) })}>
                    Bỏ
                  </button>
                </div>
              )
            })}
            <select
              aria-label="Gắn ảnh vào bài"
              className={`${INPUT} max-w-md`}
              value=""
              onChange={(e) => {
                const mediaId = Number(e.target.value)
                if (mediaId) update({ media: [...input.media, { media_id: mediaId, role: 'gallery', position: input.media.length, caption: null }] })
              }}
            >
              <option value="">+ Gắn ảnh từ thư viện…</option>
              {media.data?.items
                .filter((m) => !input.media.some((item) => item.media_id === m.id))
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {mediaLabel(m)}
                  </option>
                ))}
            </select>
            {errors.media?.map((m) => <p key={m} className="text-xs text-red-700">{m}</p>)}
          </fieldset>

          <div className="flex flex-col gap-2 md:col-span-2">
            <ErrorBanner error={save.error} shownFields={ARTICLE_FIELDS} />
            {save.isSuccess && !dirty && <p className="text-sm text-emerald-800">Đã lưu.</p>}
            <div>
              <button type="submit" className={BUTTON.primary} disabled={save.isPending}>
                {save.isPending ? 'Đang lưu…' : article ? 'Lưu thay đổi' : 'Tạo bản nháp'}
              </button>
            </div>
          </div>
        </form>
      )}
    </>
  )
}

/** Live preview with the public article renderer (citations, inline media, gallery, sources). */
function ArticlePreview({
  input,
  placeName,
  sources,
  mediaById,
}: {
  input: ArticleInput
  placeName: string
  sources: AdminSource[]
  mediaById: Map<number, AdminMedia>
}) {
  const content = input.content ?? ''
  const ordered = sourcesInCitationOrder(content, sources)
  const media = previewMedia(input.media, mediaById)
  const gallery = media.filter((m) => m.role === 'gallery').sort((a, b) => a.position - b.position)
  const cover = input.cover_media_id ? previewMedia([{ media_id: input.cover_media_id, role: 'gallery', position: 0, caption: null }], mediaById)[0] : undefined

  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-6 rounded-lg border border-dashed border-slate-300 bg-white p-6">
      <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">Xem trước · chưa lưu cũng hiển thị</p>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-slate-600">← {placeName || 'Địa điểm'}</p>
        <p className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">{ARTICLE_TYPE_LABEL[input.article_type]}</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{input.title || 'Tiêu đề'}</h1>
        {input.excerpt && <p className="text-slate-700">{input.excerpt}</p>}
      </header>
      {cover && <CreditedImage image={cover} imageClassName="aspect-video" loading="eager" />}
      <ArticleMarkdown content={content} sources={ordered} media={media} />
      {gallery.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold text-slate-900">Thư viện ảnh</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {gallery.map((item) => (
              <CreditedImage key={item.media_id} image={item} caption={item.caption} imageClassName="aspect-[4/3]" />
            ))}
          </div>
        </section>
      )}
      <section className="flex flex-col gap-3 border-t border-slate-200 pt-6">
        <h2 className="text-xl font-semibold text-slate-900">Nguồn tham khảo</h2>
        <SourceList sources={ordered} anchorId={sourceAnchorId} />
      </section>
    </article>
  )
}
