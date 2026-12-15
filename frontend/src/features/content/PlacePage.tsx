import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { AppLink } from '../../app/AppLink'
import { articlePath } from '../../app/routes'
import { getPlace, listPlaceArticles, type ArticleSummary } from '../../lib/api'
import { explorePath } from '../regions/route'
import { ContentError, ContentHeader, ContentSkeleton } from './ContentStates'
import { ARTICLE_TYPE_LABEL, DETAIL_ARTICLES_PER_PAGE, retryUnlessNotFound } from './contentUtils'
import { CreditedImage } from './CreditedImage'
import { PlaceMiniMap } from './PlaceMiniMap'

const LINK_CLASS =
  'rounded font-medium text-emerald-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800'

const SECONDARY_BUTTON =
  'min-h-11 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800'

function SectionError({ message, isRetrying, onRetry }: { message: string; isRetrying: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 p-3">
      <p className="text-sm text-red-800">{message}</p>
      <button type="button" onClick={onRetry} disabled={isRetrying} className={SECONDARY_BUTTON}>
        {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
      </button>
    </div>
  )
}

function OverviewBlock({ placeSlug, overviewSlug }: { placeSlug: string; overviewSlug: string }) {
  const query = useQuery({
    queryKey: ['places', placeSlug, 'articles', { type: 'overview' }],
    queryFn: ({ signal }) => listPlaceArticles(placeSlug, { type: 'overview', perPage: 1 }, signal),
  })
  const overview = query.data?.data[0]

  if (query.isPending) {
    return <div role="status" aria-label="Đang tải bài tổng quan" className="h-32 animate-pulse rounded-xl bg-slate-200" />
  }
  if (query.isError) {
    return (
      <SectionError
        message="Không tải được bài tổng quan."
        isRetrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    )
  }

  // The list is the source of the title and excerpt; fall back to the slug from PlaceDetail.
  const slug = overview?.slug ?? overviewSlug
  return (
    <section aria-labelledby="overview-heading" className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-emerald-50/50 p-4">
      <p className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">Bài tổng quan</p>
      <h2 id="overview-heading" className="text-xl font-semibold text-slate-900">
        {overview?.title ?? 'Tổng quan'}
      </h2>
      {overview?.excerpt && <p className="text-sm leading-6 text-slate-700">{overview.excerpt}</p>}
      <AppLink href={articlePath(slug)} className={`${LINK_CLASS} self-start text-sm`}>
        Đọc bài tổng quan →
      </AppLink>
    </section>
  )
}

function ArticleCard({ article }: { article: ArticleSummary }) {
  return (
    <AppLink
      href={articlePath(article.slug)}
      className="flex h-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
    >
      {article.cover && (
        <img
          src={article.cover.url}
          alt={article.cover.alt_text ?? ''}
          loading="lazy"
          className="aspect-video w-full rounded-lg bg-slate-200 object-cover"
        />
      )}
      <span className="text-xs font-semibold tracking-wide text-emerald-800 uppercase">
        {ARTICLE_TYPE_LABEL[article.article_type]}
      </span>
      <span className="font-semibold text-slate-900">{article.title}</span>
      <span className="line-clamp-3 text-sm text-slate-600">{article.excerpt}</span>
    </AppLink>
  )
}

function DetailArticles({ placeSlug }: { placeSlug: string }) {
  const query = useInfiniteQuery({
    queryKey: ['places', placeSlug, 'articles', { type: 'detail', perPage: DETAIL_ARTICLES_PER_PAGE }],
    queryFn: ({ pageParam, signal }) =>
      listPlaceArticles(placeSlug, { type: 'detail', page: pageParam, perPage: DETAIL_ARTICLES_PER_PAGE }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })
  const articles = query.data?.pages.flatMap((page) => page.data) ?? []

  return (
    <section aria-labelledby="details-heading" className="flex flex-col gap-3">
      <h2 id="details-heading" className="text-xl font-semibold text-slate-900">
        Bài viết chuyên sâu
      </h2>
      {query.isPending ? (
        <div role="status" aria-label="Đang tải bài viết chuyên sâu" className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : query.isError && articles.length === 0 ? (
        <SectionError
          message="Không tải được bài viết chuyên sâu."
          isRetrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : articles.length === 0 ? (
        <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">Chưa có bài viết chuyên sâu cho địa điểm này.</p>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2">
            {articles.map((article) => (
              <li key={article.slug}>
                <ArticleCard article={article} />
              </li>
            ))}
          </ul>
          {query.isFetchNextPageError && (
            <p role="alert" className="text-sm text-red-800">
              Không tải được thêm bài viết.
            </p>
          )}
          {query.hasNextPage && (
            <button
              type="button"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
              className={`${SECONDARY_BUTTON} self-start`}
            >
              {query.isFetchingNextPage ? 'Đang tải…' : 'Xem thêm bài viết'}
            </button>
          )}
        </>
      )}
    </section>
  )
}

const coordinateFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 5 })

/**
 * Place page `/places/:slug`, layout C (UI Specification 1.0, §3.1, §4.3; Work
 * Item 00010): hero image with credit, name, categories, address, short
 * description, overview article, detail articles, and a sidebar with a mini
 * map. Draft places return 404 from the public API.
 */
export function PlacePage({ slug }: { slug: string }) {
  const query = useQuery({
    queryKey: ['place', slug],
    queryFn: ({ signal }) => getPlace(slug, signal),
    retry: retryUnlessNotFound,
  })
  const place = query.data?.data

  return (
    <div className="min-h-dvh bg-white">
      <ContentHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:py-10">
        {query.isPending ? (
          <ContentSkeleton label="Đang tải địa điểm" />
        ) : query.isError ? (
          <ContentError
            error={query.error}
            noun="địa điểm"
            isRetrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : (
          place && (
            <div className="grid gap-8 lg:grid-cols-3">
              <article className="flex flex-col gap-6 lg:col-span-2">
                {place.cover ? (
                  <CreditedImage image={place.cover} imageClassName="aspect-[16/9]" loading="eager" />
                ) : (
                  <div className="aspect-[16/9] w-full rounded-xl bg-slate-200" aria-hidden="true" />
                )}

                <header className="flex flex-col gap-3">
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900 lg:text-4xl">{place.name}</h1>
                  {place.categories.length > 0 && (
                    <ul aria-label="Danh mục" className="flex flex-wrap gap-2">
                      {place.categories.map((category) => (
                        <li
                          key={category.slug}
                          className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                        >
                          {category.name}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-sm text-slate-600">
                    {[place.address, place.region.name].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-base leading-7 text-slate-800">{place.short_description}</p>
                </header>

                {place.overview_slug && <OverviewBlock placeSlug={place.slug} overviewSlug={place.overview_slug} />}

                <DetailArticles placeSlug={place.slug} />
              </article>

              <aside aria-label="Thông tin địa điểm" className="flex flex-col gap-4">
                <PlaceMiniMap
                  name={place.name}
                  latitude={place.coordinates.latitude}
                  longitude={place.coordinates.longitude}
                />
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  <dt className="text-slate-600">Khu vực</dt>
                  <dd className="text-slate-900">{place.region.name}</dd>
                  <dt className="text-slate-600">Tọa độ</dt>
                  <dd className="text-slate-900">
                    {coordinateFormat.format(place.coordinates.latitude)}, {coordinateFormat.format(place.coordinates.longitude)}
                  </dd>
                </dl>
                <AppLink
                  href={`${explorePath(place.region.slug)}?place=${encodeURIComponent(place.slug)}`}
                  className={`${LINK_CLASS} text-sm`}
                >
                  Xem trên bản đồ khám phá →
                </AppLink>
                <div className="rounded-xl border border-dashed border-slate-300 p-3 text-sm text-slate-600">
                  <p className="font-semibold text-slate-800">Trợ lý AI</p>
                  <p>Sắp có trong phiên bản 1.1.</p>
                </div>
              </aside>
            </div>
          )
        )}
      </main>
    </div>
  )
}
