import { useQuery } from '@tanstack/react-query'
import { AppLink } from '../../app/AppLink'
import { placePath } from '../../app/routes'
import { getArticle } from '../../lib/api'
import { ArticleMarkdown, SourceList } from './ArticleMarkdown'
import { sourceAnchorId } from './citations'
import { ContentError, ContentHeader, ContentSkeleton } from './ContentStates'
import { ARTICLE_TYPE_LABEL, formatDate, retryUnlessNotFound } from './contentUtils'
import { CreditedImage } from './CreditedImage'

/**
 * Article page `/articles/:slug` (UI Specification 1.0, §4.4; Work Item 00010).
 * The public API returns 404 for drafts, which shows "Không tìm thấy bài viết".
 */
export function ArticlePage({ slug }: { slug: string }) {
  const query = useQuery({
    queryKey: ['article', slug],
    queryFn: ({ signal }) => getArticle(slug, signal),
    retry: retryUnlessNotFound,
  })
  const article = query.data?.data
  const gallery = article?.media.filter((item) => item.role === 'gallery').sort((a, b) => a.position - b.position)

  return (
    <div className="min-h-dvh bg-white">
      <ContentHeader />
      <main className="mx-auto w-full max-w-[720px] px-4 py-6 lg:py-10">
        {query.isPending ? (
          <ContentSkeleton label="Đang tải bài viết" />
        ) : query.isError ? (
          <ContentError
            error={query.error}
            noun="bài viết"
            isRetrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          article && (
            <article className="flex flex-col gap-6">
              <header className="flex flex-col gap-2">
                <nav aria-label="Đường dẫn" className="text-sm text-slate-600">
                  <AppLink
                    href={placePath(article.place.slug)}
                    className="rounded underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                  >
                    ← {article.place.name}
                  </AppLink>
                </nav>
                <p className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">
                  {ARTICLE_TYPE_LABEL[article.article_type]}
                  {article.categories.length > 0 && ` · ${article.categories.map((c) => c.name).join(', ')}`}
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 lg:text-4xl">{article.title}</h1>
                <p className="text-sm text-slate-600">
                  <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
                </p>
              </header>

              {article.cover && <CreditedImage image={article.cover} imageClassName="aspect-video" loading="eager" />}

              {article.content.trim() ? (
                <ArticleMarkdown content={article.content} sources={article.sources} media={article.media} />
              ) : (
                <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">Bài viết chưa có nội dung.</p>
              )}

              {gallery && gallery.length > 0 && (
                <section aria-labelledby="gallery-heading" className="flex flex-col gap-3">
                  <h2 id="gallery-heading" className="text-xl font-semibold text-slate-900">
                    Thư viện ảnh
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {gallery.map((item) => (
                      <CreditedImage key={item.media_id} image={item} caption={item.caption} imageClassName="aspect-[4/3]" />
                    ))}
                  </div>
                </section>
              )}

              <section aria-labelledby="sources-heading" className="flex flex-col gap-3 border-t border-slate-200 pt-6">
                <h2 id="sources-heading" className="text-xl font-semibold text-slate-900">
                  Nguồn tham khảo
                </h2>
                <SourceList sources={article.sources} anchorId={sourceAnchorId} />
              </section>
            </article>
          )
        )}
      </main>
    </div>
  )
}
