import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { isPlainLeftClick } from '../../app/navigation'
import { ApiError, getRegion, listCategories, listPlaces, listRegionChildren } from '../../lib/api'
import { MapView } from '../map/MapView'
import { ViewportTracker } from '../map/ViewportTracker'
import { DEFAULT_SHEET_LEVEL, SHEET_LEVEL_LABEL, nextSheetLevel, type SheetLevel } from '../places/bottomSheet'
import { CategoryChips } from '../places/CategoryChips'
import { PlaceList } from '../places/PlaceList'
import { PlaceMarkers } from '../places/PlaceMarkers'
import {
  COUNTRY_REGION_NAME,
  COUNTRY_REGION_SLUG,
  DEFAULT_REGION_NAME,
  DEFAULT_REGION_SLUG,
  PLACES_PER_PAGE,
  REGIONS_PER_PAGE,
} from '../places/places'
import type { SelectionSource } from '../places/selection'
import { usePlaceSelection } from '../places/usePlaceSelection'
import { RegionMarkers } from '../regions/RegionMarkers'
import { RegionPicker } from '../regions/RegionPicker'
import { RegionViewport, type RegionView } from '../regions/RegionViewport'
import { explorePath } from '../regions/route'
import { SearchBox } from '../search/SearchBox'

const SHEET_HEIGHT_CLASS: Record<SheetLevel, string> = {
  collapsed: 'h-28',
  half: 'h-1/2',
  // Leaves the floating search header visible.
  full: 'h-[calc(100%-4.5rem)]',
}

const COUNTRY_VIEW: RegionView = { kind: 'country' }

interface ListState {
  /** Visible map area, "south,west,north,east"; null until the map has settled. */
  bbox: string | null
  /** Category slug of the selected chip; null for "Tất cả". */
  category: string | null
  page: number
}

export interface ExplorePageProps {
  /** Region of `/explore/:regionSlug`, or null for `/` (the whole of Vietnam). */
  regionSlug: string | null
  navigate: (path: string) => void
}

/**
 * Explore page, layout B (UI Specification 1.0, §3.1, §4.1, §4.2; canvas
 * "Layout desktop B"): full-screen map with a floating 400px panel holding the
 * logo, search, region, category chips and list on desktop; a floating search
 * header and a bottom sheet on mobile.
 *
 * - `/` shows Vietnam with clickable region labels; `/explore/:regionSlug`
 *   moves the map to the region's center and default zoom (Work Item 00027, AC02).
 * - The list and markers show the published places inside the visible map
 *   area, fetched again 300ms after the map stops moving (Work Item 00027).
 * - Markers and the list share one selected place (Work Item 00017).
 */
export function ExplorePage({ regionSlug, navigate }: ExplorePageProps) {
  const [list, setList] = useState<ListState>({ bbox: null, category: null, page: 1 })
  const [sheetLevel, setSheetLevel] = useState<SheetLevel>(DEFAULT_SHEET_LEVEL)
  const [mapReady, setMapReady] = useState(false)
  const [refocusToken, setRefocusToken] = useState(0)
  const { selection, select, clear } = usePlaceSelection()

  const regionQuery = useQuery({
    queryKey: ['region', regionSlug],
    queryFn: ({ signal }) => getRegion(regionSlug as string, signal),
    enabled: regionSlug !== null,
    // An unknown region slug will not appear on retry.
    retry: (failureCount, error) => !(error instanceof ApiError && error.status === 404) && failureCount < 3,
  })

  const regionsQuery = useQuery({
    queryKey: ['regions', COUNTRY_REGION_SLUG, 'children', { perPage: REGIONS_PER_PAGE }],
    queryFn: ({ signal }) => listRegionChildren(COUNTRY_REGION_SLUG, { perPage: REGIONS_PER_PAGE }, signal),
  })

  const categoriesQuery = useQuery({
    queryKey: ['categories', { appliesTo: 'place' }],
    queryFn: ({ signal }) => listCategories({ appliesTo: 'place' }, signal),
    staleTime: 5 * 60 * 1000,
  })

  const region = regionSlug === null ? undefined : regionQuery.data?.data
  const regionName = region?.name ?? (regionSlug === DEFAULT_REGION_SLUG ? DEFAULT_REGION_NAME : undefined)

  const headingName = regionSlug === null ? COUNTRY_REGION_NAME : (regionName ?? '…')

  const view = useMemo<RegionView | null>(() => {
    if (regionSlug === null) return COUNTRY_VIEW
    return region ? { kind: 'region', region } : null
  }, [regionSlug, region])

  const placesParams = {
    region: regionSlug ?? undefined,
    bbox: list.bbox ?? undefined,
    category: list.category ?? undefined,
    page: list.page,
    perPage: PLACES_PER_PAGE,
  }
  const placesQuery = useQuery({
    queryKey: ['places', placesParams],
    queryFn: ({ signal }) => listPlaces(placesParams, signal),
    enabled: mapReady && list.bbox !== null && (regionSlug === null || regionQuery.isSuccess),
    placeholderData: keepPreviousData,
  })

  const places = placesQuery.data?.data
  const meta = placesQuery.data?.meta

  const handleMapReady = useCallback(() => setMapReady(true), [])

  const handleViewportChange = useCallback(
    (bbox: string) => {
      // Ignore the map until it shows the route's region, so the first list is for that region.
      if (!mapReady) return
      setList((state) => (state.bbox === bbox ? state : { ...state, bbox, page: 1 }))
    },
    [mapReady],
  )

  const setPage = useCallback((page: number) => setList((state) => ({ ...state, page })), [])
  const setCategory = useCallback(
    (category: string | null) => setList((state) => (state.category === category ? state : { ...state, category, page: 1 })),
    [],
  )

  const goToRegion = useCallback(
    (slug: string | null) => {
      if (slug === regionSlug) {
        setRefocusToken((token) => token + 1)
        return
      }
      clear()
      setList((state) => ({ ...state, page: 1 }))
      navigate(explorePath(slug))
    },
    [clear, navigate, regionSlug],
  )

  const handleSelect = useCallback(
    (slug: string, source: SelectionSource) => {
      select(slug, source)
      if (source === 'marker') {
        // UI Spec §4.2: picking a marker brings the sheet back to half height.
        setSheetLevel('half')
      }
    },
    [select],
  )
  const selectFromMarker = useCallback((slug: string) => handleSelect(slug, 'marker'), [handleSelect])
  const selectFromList = useCallback((slug: string) => handleSelect(slug, 'list'), [handleSelect])

  const handleResetView = useCallback(() => {
    if (regionSlug !== null) {
      goToRegion(null)
    }
  }, [goToRegion, regionSlug])

  const regionNotFound = regionSlug !== null && regionQuery.isError
  const countLabel = meta ? `${meta.total} địa điểm` : 'Địa điểm'
  const viewportCountLabel = meta ? `${meta.total} địa điểm trong vùng bản đồ đang xem` : 'Địa điểm'

  return (
    <div className="relative h-dvh overflow-hidden bg-surface-sunken">
      <MapView onResetView={handleResetView}>
        <RegionViewport view={view} refocusToken={refocusToken} sheetLevel={sheetLevel} onReady={handleMapReady} />
        <ViewportTracker onChange={handleViewportChange} />
        {regionSlug === null && regionsQuery.data && (
          <RegionMarkers regions={regionsQuery.data.data} onSelect={goToRegion} />
        )}
        {places && (
          <PlaceMarkers places={places} selection={selection} sheetLevel={sheetLevel} onSelect={selectFromMarker} />
        )}
      </MapView>

      {/* Mobile: logo and search float over the map (UI Spec §4.2). */}
      <header className="absolute inset-x-3 top-3 z-[1000] flex items-center gap-2 lg:hidden">
        <span className="flex h-11 shrink-0 items-center rounded-[10px] bg-surface-raised px-3 text-lg font-extrabold text-primary shadow-float">
          Atlas
        </span>
        <SearchBox floating className="flex-1" />
      </header>

      <aside
        aria-label="Khám phá"
        className={`absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl bg-surface-raised shadow-float transition-[height] duration-200 lg:inset-x-auto lg:top-6 lg:bottom-6 lg:left-6 lg:h-auto lg:w-[400px] lg:rounded-2xl ${SHEET_HEIGHT_CLASS[sheetLevel]}`}
      >
        <button
          type="button"
          onClick={() => setSheetLevel(nextSheetLevel)}
          aria-label={`${countLabel}. ${SHEET_LEVEL_LABEL[sheetLevel]}`}
          className="flex min-h-11 shrink-0 flex-col items-center gap-2 rounded-t-2xl px-4 pt-2 pb-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />
          <span className="text-sm font-semibold text-ink">{countLabel}</span>
        </button>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-visible">
          <div className="flex shrink-0 flex-col gap-3.5 border-b border-line px-4 pb-4 lg:px-5 lg:pt-5">
            <div className="hidden flex-col gap-3.5 lg:flex">
              <p className="m-0 text-[22px] leading-7 font-extrabold text-primary">Atlas</p>
              <SearchBox />
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-0.5">
                <nav aria-label="Khu vực đang xem" className="text-[13px] text-ink-muted">
                  {regionSlug === null ? (
                    <span aria-current="page">{COUNTRY_REGION_NAME}</span>
                  ) : (
                    <>
                      <a
                        href={explorePath(null)}
                        onClick={(event) => {
                          if (!isPlainLeftClick(event)) return
                          event.preventDefault()
                          goToRegion(null)
                        }}
                        className="rounded underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {COUNTRY_REGION_NAME}
                      </a>
                      {' › '}
                      <span aria-current="page">{regionName ?? '…'}</span>
                    </>
                  )}
                </nav>
                <h1 className="m-0 text-2xl leading-8 font-bold text-ink">Khám phá {headingName}</h1>
              </div>
              <RegionPicker
                currentSlug={regionSlug}
                regions={regionsQuery.data?.data}
                isPending={regionsQuery.isPending}
                error={regionsQuery.error}
                onRetry={() => void regionsQuery.refetch()}
                onSelect={goToRegion}
              />
            </div>

            <CategoryChips
              categories={categoriesQuery.data?.data}
              selected={list.category}
              onSelect={setCategory}
            />
          </div>

          <div className="flex flex-col gap-2 p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {!regionNotFound && (
              <p className="m-0 hidden px-1 text-sm font-semibold text-ink lg:block">{viewportCountLabel}</p>
            )}

            {regionNotFound ? (
              <div role="alert" className="flex flex-col items-start gap-2 rounded-[10px] bg-danger-tint p-3">
                <p className="text-sm text-danger">
                  {regionQuery.error instanceof ApiError && regionQuery.error.status === 404
                    ? 'Không tìm thấy khu vực này.'
                    : `Không tải được khu vực. ${regionQuery.error?.message ?? ''}`}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void regionQuery.refetch()}
                    className="min-h-11 rounded-[10px] border border-line-strong bg-surface-raised px-4 text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Thử lại
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRegion(null)}
                    className="min-h-11 rounded-[10px] bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Về toàn Việt Nam
                  </button>
                </div>
              </div>
            ) : (
              <PlaceList
                places={places}
                page={meta?.current_page ?? list.page}
                lastPage={meta?.last_page ?? 1}
                isPending={placesQuery.isPending}
                isFetching={placesQuery.isFetching}
                error={placesQuery.error}
                selection={selection}
                onSelect={selectFromList}
                onRetry={() => void placesQuery.refetch()}
                onPageChange={setPage}
                emptyAction={
                  list.category !== null
                    ? { label: 'Xem tất cả danh mục', onClick: () => setCategory(null) }
                    : { label: `Về ${DEFAULT_REGION_NAME}`, onClick: () => goToRegion(DEFAULT_REGION_SLUG) }
                }
              />
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}
