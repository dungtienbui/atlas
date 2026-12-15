import 'leaflet/dist/leaflet.css'
import { useInfiniteQuery, useQuery, type UseInfiniteQueryResult, type InfiniteData } from '@tanstack/react-query'
import { divIcon } from 'leaflet'
import { useEffect, useId, useState } from 'react'
import { AttributionControl, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { AppLink } from '../../app/AppLink'
import { articlePath } from '../../app/routes'
import {
  getArticle,
  getPlace,
  listPlaceArticles,
  type ArticleSummary,
  type Paginated,
  type PlaceDetail,
} from '../../lib/api'
import { DESKTOP_MIN_WIDTH, MAX_ZOOM, resolveTileConfig } from '../map/mapConfig'
import { MARKER_CLASS_NAME, markerHtml, markerSize } from '../places/markerStyle'
import { PLACE_FOCUS_ZOOM } from '../places/places'
import { explorePath } from '../regions/route'
import { SearchBox } from '../search/SearchBox'
import { SourceList } from './ArticleMarkdown'
import { ContentError, ContentSkeleton } from './ContentStates'
import { ARTICLE_TYPE_LABEL, DETAIL_ARTICLES_PER_PAGE, retryUnlessNotFound } from './contentUtils'
import { PLACE_TABS, placeTabLabel, type PlaceTab } from './placeTabs'

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
const LINK_CLASS = `rounded font-semibold text-primary underline-offset-2 hover:underline ${FOCUS_RING}`
const SECONDARY_BUTTON = `min-h-11 rounded-[10px] border border-line-strong bg-surface-raised px-4 text-sm font-semibold text-ink hover:bg-surface disabled:opacity-50 ${FOCUS_RING}`

/** Width of the place drawer on desktop (layout B). */
const DRAWER_WIDTH = 600

const tileConfig = resolveTileConfig(import.meta.env)
const selectedSize = markerSize(true)
const selectedIcon = divIcon({
  className: MARKER_CLASS_NAME,
  html: markerHtml(true),
  iconSize: [selectedSize, selectedSize],
  iconAnchor: [selectedSize / 2, selectedSize / 2],
})

type DetailArticlesQuery = UseInfiniteQueryResult<InfiniteData<Paginated<ArticleSummary>>, Error>

function SectionError({ message, isRetrying, onRetry }: { message: string; isRetrying: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-danger-tint p-3">
      <p className="text-sm text-danger">{message}</p>
      <button type="button" onClick={onRetry} disabled={isRetrying} className={SECONDARY_BUTTON}>
        {isRetrying ? 'Đang thử lại…' : 'Thử lại'}
      </button>
    </div>
  )
}

/** Moves the place into the middle of the part of the map the drawer does not cover. */
function CenterBesideDrawer({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap()
  useEffect(() => {
    const point = map.project([latitude, longitude], PLACE_FOCUS_ZOOM).add([DRAWER_WIDTH / 2, 0])
    map.setView(map.unproject(point, PLACE_FOCUS_ZOOM), PLACE_FOCUS_ZOOM, { animate: false })
  }, [map, latitude, longitude])
  return null
}

/** Dimmed map behind the drawer (desktop only), with the place's accent marker. */
function BackdropMap({ place }: { place: PlaceDetail }) {
  const { latitude, longitude } = place.coordinates
  return (
    <div className="absolute inset-0 z-0" aria-hidden="true">
      <MapContainer
        center={[latitude, longitude]}
        zoom={PLACE_FOCUS_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        className="h-full w-full"
      >
        <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} maxZoom={MAX_ZOOM} />
        <AttributionControl position="bottomleft" />
        <Marker position={[latitude, longitude]} icon={selectedIcon} interactive={false} keyboard={false} />
        <CenterBesideDrawer latitude={latitude} longitude={longitude} />
      </MapContainer>
    </div>
  )
}

/** Cover image filling the top of the drawer, with the credit line over its corner. */
function Hero({ place, closeHref }: { place: PlaceDetail; closeHref: string }) {
  const [failed, setFailed] = useState(false)
  const cover = place.cover
  const credit = cover ? `Ảnh: ${cover.credit} · ${cover.license}` : null

  return (
    <div className="relative h-[220px] shrink-0 bg-surface-sunken lg:h-[260px]">
      {cover && !failed && (
        <img
          src={cover.url}
          alt={cover.alt_text ?? ''}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
      <AppLink
        href={closeHref}
        aria-label="Đóng, về bản đồ khám phá"
        className={`absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-surface-raised text-ink shadow-float hover:bg-surface ${FOCUS_RING}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </AppLink>
      {credit && (
        <p className="absolute bottom-2.5 left-4 m-0 max-w-[calc(100%-2rem)] truncate rounded-[6px] bg-surface-raised/90 px-2 py-0.5 text-xs text-ink-soft">
          {cover?.source_url ? (
            <a href={cover.source_url} target="_blank" rel="noopener noreferrer" className={`underline-offset-2 hover:underline ${FOCUS_RING}`}>
              {credit}
            </a>
          ) : (
            credit
          )}
        </p>
      )}
    </div>
  )
}

function OverviewCard({ placeSlug, overviewSlug }: { placeSlug: string; overviewSlug: string }) {
  const query = useQuery({
    queryKey: ['places', placeSlug, 'articles', { type: 'overview' }],
    queryFn: ({ signal }) => listPlaceArticles(placeSlug, { type: 'overview', perPage: 1 }, signal),
  })
  const overview = query.data?.data[0]

  if (query.isPending) {
    return <div role="status" aria-label="Đang tải bài tổng quan" className="h-32 animate-pulse rounded-[10px] bg-surface-sunken" />
  }
  if (query.isError) {
    return (
      <SectionError message="Không tải được bài tổng quan." isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
    )
  }

  // The list is the source of the title and excerpt; fall back to the slug from PlaceDetail.
  const slug = overview?.slug ?? overviewSlug
  return (
    <section
      aria-labelledby="overview-heading"
      className="flex flex-col gap-2 rounded-[10px] border border-line bg-surface-raised p-[18px]"
    >
      <p className="m-0 text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">Bài tổng quan</p>
      <h2 id="overview-heading" className="m-0 text-xl leading-7 font-bold text-ink">
        {overview?.title ?? 'Tổng quan'}
      </h2>
      {overview?.excerpt && <p className="m-0 line-clamp-3 text-[15px] leading-6 text-ink-soft">{overview.excerpt}</p>}
      <AppLink href={articlePath(slug)} className={`${LINK_CLASS} self-start text-sm`}>
        Đọc toàn bài →
      </AppLink>
    </section>
  )
}

/** "Đọc thêm" on the overview tab: the first detail articles as one-line links. */
function ReadMore({ query, onShowAll }: { query: DetailArticlesQuery; onShowAll: () => void }) {
  const articles = query.data?.pages[0]?.data.slice(0, 3) ?? []
  const total = query.data?.pages[0]?.meta.total ?? 0
  if (articles.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="read-more-heading" className="flex flex-col gap-2">
      <h2 id="read-more-heading" className="m-0 text-[17px] leading-6 font-semibold text-ink">
        Đọc thêm
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {articles.map((article) => (
          <li key={article.slug}>
            <AppLink
              href={articlePath(article.slug)}
              className={`flex min-h-11 items-center justify-between gap-3 rounded-[10px] border border-line bg-surface-raised px-3.5 py-3 text-[15px] font-semibold text-ink hover:border-primary ${FOCUS_RING}`}
            >
              <span className="min-w-0">{article.title}</span>
              <span className="text-primary" aria-hidden="true">
                →
              </span>
            </AppLink>
          </li>
        ))}
      </ul>
      {total > articles.length && (
        <button type="button" onClick={onShowAll} className={`${LINK_CLASS} min-h-11 self-start text-sm`}>
          Xem tất cả {total} bài viết
        </button>
      )}
    </section>
  )
}

function ArticleRow({ article }: { article: ArticleSummary }) {
  return (
    <AppLink
      href={articlePath(article.slug)}
      className={`flex gap-3 rounded-[10px] border border-line bg-surface-raised p-3 hover:border-primary ${FOCUS_RING}`}
    >
      {article.cover ? (
        <img
          src={article.cover.url}
          alt={article.cover.alt_text ?? ''}
          loading="lazy"
          className="h-[72px] w-24 shrink-0 rounded-[6px] bg-surface-sunken object-cover"
        />
      ) : (
        <div className="h-[72px] w-24 shrink-0 rounded-[6px] bg-surface-sunken" aria-hidden="true" />
      )}
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">
          {ARTICLE_TYPE_LABEL[article.article_type]}
        </span>
        <span className="font-semibold text-ink">{article.title}</span>
        <span className="line-clamp-2 text-sm text-ink-muted">{article.excerpt}</span>
      </span>
    </AppLink>
  )
}

function ArticlesTab({ query }: { query: DetailArticlesQuery }) {
  const articles = query.data?.pages.flatMap((page) => page.data) ?? []

  if (query.isPending) {
    return (
      <div role="status" aria-label="Đang tải bài viết chuyên sâu" className="flex flex-col gap-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-[10px] bg-surface-sunken" />
        ))}
      </div>
    )
  }
  if (query.isError && articles.length === 0) {
    return (
      <SectionError
        message="Không tải được bài viết chuyên sâu."
        isRetrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    )
  }
  if (articles.length === 0) {
    return <p className="m-0 rounded-[10px] bg-surface-sunken p-3 text-sm text-ink-soft">Chưa có bài viết chuyên sâu cho địa điểm này.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="sr-only">Bài viết chuyên sâu</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {articles.map((article) => (
          <li key={article.slug}>
            <ArticleRow article={article} />
          </li>
        ))}
      </ul>
      {query.isFetchNextPageError && (
        <p role="alert" className="m-0 text-sm text-danger">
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
    </div>
  )
}

/** Sources of the overview article, and the credit of the cover image. */
function SourcesTab({ place }: { place: PlaceDetail }) {
  const overviewSlug = place.overview_slug
  const query = useQuery({
    queryKey: ['article', overviewSlug],
    queryFn: ({ signal }) => getArticle(overviewSlug as string, signal),
    enabled: overviewSlug !== null,
    retry: retryUnlessNotFound,
  })

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="sources-heading" className="flex flex-col gap-2">
        <h2 id="sources-heading" className="m-0 text-[17px] leading-6 font-semibold text-ink">
          Nguồn tham khảo của bài tổng quan
        </h2>
        {overviewSlug === null ? (
          <p className="m-0 text-sm text-ink-muted">Địa điểm chưa có bài tổng quan.</p>
        ) : query.isPending ? (
          <div role="status" aria-label="Đang tải nguồn tham khảo" className="h-20 animate-pulse rounded-[10px] bg-surface-sunken" />
        ) : query.isError ? (
          <SectionError message="Không tải được nguồn tham khảo." isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
        ) : (
          <SourceList sources={query.data.data.sources} anchorId={(index) => `place-source-${index + 1}`} />
        )}
      </section>
      {place.cover && (
        <section aria-labelledby="image-credit-heading" className="flex flex-col gap-1">
          <h2 id="image-credit-heading" className="m-0 text-[17px] leading-6 font-semibold text-ink">
            Ảnh đại diện
          </h2>
          <p className="m-0 text-sm text-ink-soft">
            {place.cover.credit} · {place.cover.license}
          </p>
        </section>
      )}
    </div>
  )
}

const coordinateFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 5 })

function PlaceDrawerContent({ place, closeHref }: { place: PlaceDetail; closeHref: string }) {
  const [tab, setTab] = useState<PlaceTab>('overview')
  const tabsId = useId()
  const detailQuery: DetailArticlesQuery = useInfiniteQuery({
    queryKey: ['places', place.slug, 'articles', { type: 'detail', perPage: DETAIL_ARTICLES_PER_PAGE }],
    queryFn: ({ pageParam, signal }) =>
      listPlaceArticles(place.slug, { type: 'detail', page: pageParam, perPage: DETAIL_ARTICLES_PER_PAGE }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  })
  const detailTotal = detailQuery.data?.pages[0]?.meta.total
  const tabId = (value: PlaceTab) => `${tabsId}-tab-${value}`
  const panelId = (value: PlaceTab) => `${tabsId}-panel-${value}`
  const kicker = place.categories.map((category) => category.name).join(' · ')

  return (
    <>
      <Hero place={place} closeHref={closeHref} />

      <header className="flex flex-col gap-2 px-5 pt-5 lg:px-7">
        {kicker && <p className="m-0 text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">{kicker}</p>}
        <h1 className="m-0 text-[28px] leading-9 font-bold tracking-[-0.01em] text-ink lg:text-[32px] lg:leading-10">
          {place.name}
        </h1>
        <p className="m-0 text-sm text-ink-muted">{[place.address, place.region.name].filter(Boolean).join(' · ')}</p>
      </header>

      <div
        role="tablist"
        aria-label="Nội dung địa điểm"
        className="mt-4 flex shrink-0 gap-6 overflow-x-auto border-b border-line px-5 text-sm font-semibold lg:px-7"
      >
        {PLACE_TABS.map((value) => {
          const selected = value === tab
          return (
            <button
              key={value}
              id={tabId(value)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(value)}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(value)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                const step = event.key === 'ArrowRight' ? 1 : -1
                const next = PLACE_TABS[(PLACE_TABS.indexOf(value) + step + PLACE_TABS.length) % PLACE_TABS.length]
                setTab(next)
                document.getElementById(tabId(next))?.focus()
              }}
              className={`-mb-px h-11 shrink-0 border-b-[3px] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                selected ? 'border-primary text-primary' : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {placeTabLabel(value, detailTotal)}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={panelId(tab)}
        aria-labelledby={tabId(tab)}
        tabIndex={0}
        className="flex flex-col gap-4 px-5 py-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:px-7"
      >
        {tab === 'overview' && (
          <>
            <p className="m-0 text-base leading-[26px] text-ink">{place.short_description}</p>
            {place.overview_slug && <OverviewCard placeSlug={place.slug} overviewSlug={place.overview_slug} />}
            <ReadMore query={detailQuery} onShowAll={() => setTab('articles')} />
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-ink-muted">Khu vực</dt>
              <dd className="m-0 text-ink">{place.region.name}</dd>
              <dt className="text-ink-muted">Tọa độ</dt>
              <dd className="m-0 text-ink">
                {coordinateFormat.format(place.coordinates.latitude)}, {coordinateFormat.format(place.coordinates.longitude)}
              </dd>
            </dl>
          </>
        )}
        {tab === 'articles' && <ArticlesTab query={detailQuery} />}
        {tab === 'sources' && <SourcesTab place={place} />}
      </div>
    </>
  )
}

/**
 * Place page `/places/:slug`, layout B (canvas "Layout desktop B", Place
 * detail drawer): a 600px drawer on the right over the dimmed map, centered on
 * the place; full width on mobile. The drawer has the cover image with its
 * credit, name, categories, address and the tabs "Tổng quan", "Bài viết (N)"
 * and "Nguồn". Draft places return 404 from the public API.
 */
export function PlacePage({ slug }: { slug: string }) {
  const query = useQuery({
    queryKey: ['place', slug],
    queryFn: ({ signal }) => getPlace(slug, signal),
    retry: retryUnlessNotFound,
  })
  const place = query.data?.data
  const [isDesktop] = useState(() => window.innerWidth >= DESKTOP_MIN_WIDTH)
  const backHref = place ? `${explorePath(place.region.slug)}?place=${encodeURIComponent(place.slug)}` : '/'

  return (
    <div className="relative h-dvh overflow-hidden bg-surface-sunken">
      {isDesktop && place && <BackdropMap place={place} />}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-ink/25" />

      <div className="absolute top-6 left-6 z-[2] hidden items-center gap-3 lg:flex">
        <AppLink
          href={backHref}
          className={`flex h-11 items-center gap-1.5 rounded-[10px] bg-surface-raised px-3.5 text-sm font-semibold text-ink shadow-float hover:bg-surface ${FOCUS_RING}`}
        >
          ← Về danh sách
        </AppLink>
        <SearchBox floating className="w-[360px]" />
      </div>

      <aside
        aria-label={place ? `Chi tiết ${place.name}` : 'Chi tiết địa điểm'}
        className="absolute inset-y-0 right-0 z-[2] flex w-full flex-col overflow-y-auto bg-surface shadow-[-8px_0_24px_rgba(28,36,32,0.16)] lg:w-[600px]"
      >
        {query.isPending ? (
          <div className="p-5">
            <ContentSkeleton label="Đang tải địa điểm" />
          </div>
        ) : query.isError ? (
          <div className="p-5">
            <ContentError error={query.error} noun="địa điểm" isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
          </div>
        ) : (
          place && <PlaceDrawerContent place={place} closeHref={backHref} />
        )}
      </aside>
    </div>
  )
}
