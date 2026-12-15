import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState, type MouseEvent } from 'react'
import { ApiError, getRegion, listPlaces, listRegionChildren } from '../../lib/api'
import { MapView } from '../map/MapView'
import { ViewportTracker } from '../map/ViewportTracker'
import { DEFAULT_SHEET_LEVEL, SHEET_LEVEL_LABEL, nextSheetLevel, type SheetLevel } from '../places/bottomSheet'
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

const SHEET_HEIGHT_CLASS: Record<SheetLevel, string> = {
  collapsed: 'h-28',
  half: 'h-1/2',
  full: 'h-[calc(100%-1rem)]',
}

const COUNTRY_VIEW: RegionView = { kind: 'country' }

interface ListState {
  /** Visible map area, "south,west,north,east"; null until the map has settled. */
  bbox: string | null
  page: number
}

export interface ExplorePageProps {
  /** Region of `/explore/:regionSlug`, or null for `/` (the whole of Vietnam). */
  regionSlug: string | null
  navigate: (path: string) => void
}

function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

/**
 * Explore page, layout B (UI Specification 1.0, §3.1, §4.1, §4.2): full-screen
 * map with a floating panel on desktop and a bottom sheet on mobile.
 *
 * - `/` shows Vietnam with clickable region labels; `/explore/:regionSlug`
 *   moves the map to the region's center and default zoom (Work Item 00027, AC02).
 * - The list and markers show the published places inside the visible map
 *   area, fetched again 300ms after the map stops moving (Work Item 00027).
 * - Markers and the list share one selected place (Work Item 00017).
 */
export function ExplorePage({ regionSlug, navigate }: ExplorePageProps) {
  const [list, setList] = useState<ListState>({ bbox: null, page: 1 })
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

  const region = regionSlug === null ? undefined : regionQuery.data?.data
  const regionName = region?.name ?? (regionSlug === DEFAULT_REGION_SLUG ? DEFAULT_REGION_NAME : undefined)

  const view = useMemo<RegionView | null>(() => {
    if (regionSlug === null) return COUNTRY_VIEW
    return region ? { kind: 'region', region } : null
  }, [regionSlug, region])

  const placesParams = {
    region: regionSlug ?? undefined,
    bbox: list.bbox ?? undefined,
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
      setList((state) => (state.bbox === bbox ? state : { bbox, page: 1 }))
    },
    [mapReady],
  )

  const setPage = useCallback((page: number) => setList((state) => ({ ...state, page })), [])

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
    <div className="flex h-dvh flex-col bg-slate-50">
      <header className="z-[1100] flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4 lg:px-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Atlas</h1>
      </header>

      <main className="relative min-h-0 flex-1">
        <MapView onResetView={handleResetView}>
          <RegionViewport view={view} refocusToken={refocusToken} sheetLevel={sheetLevel} onReady={handleMapReady} />
          <ViewportTracker onChange={handleViewportChange} />
          {regionSlug === null && regionsQuery.data && (
            <RegionMarkers regions={regionsQuery.data.data} onSelect={goToRegion} />
          )}
          {places && (
            <PlaceMarkers
              places={places}
              selection={selection}
              sheetLevel={sheetLevel}
              onSelect={selectFromMarker}
            />
          )}
        </MapView>

        <aside
          aria-label="Khám phá"
          className={`absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl bg-white shadow-lg transition-[height] duration-200 lg:inset-x-auto lg:top-4 lg:bottom-4 lg:left-4 lg:h-auto lg:w-[400px] lg:rounded-2xl ${SHEET_HEIGHT_CLASS[sheetLevel]}`}
        >
          <button
            type="button"
            onClick={() => setSheetLevel(nextSheetLevel)}
            aria-label={`${countLabel}. ${SHEET_LEVEL_LABEL[sheetLevel]}`}
            className="flex min-h-11 shrink-0 flex-col items-center gap-2 rounded-t-2xl px-4 pt-2 pb-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-800 lg:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
            <span className="text-sm font-semibold text-slate-900">{countLabel}</span>
          </button>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 lg:pt-4">
            <div className="flex flex-col gap-2">
              <nav aria-label="Khu vực đang xem" className="text-sm text-slate-600">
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
                      className="rounded underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                    >
                      {COUNTRY_REGION_NAME}
                    </a>
                    {' › '}
                    <span aria-current="page">{regionName ?? '…'}</span>
                  </>
                )}
              </nav>
              <RegionPicker
                currentSlug={regionSlug}
                regions={regionsQuery.data?.data}
                isPending={regionsQuery.isPending}
                error={regionsQuery.error}
                onRetry={() => void regionsQuery.refetch()}
                onSelect={goToRegion}
              />
              {!regionNotFound && (
                <p className="hidden text-sm font-semibold text-slate-900 lg:block">{viewportCountLabel}</p>
              )}
            </div>

            {regionNotFound ? (
              <div role="alert" className="flex flex-col items-start gap-2 rounded-xl bg-red-50 p-3">
                <p className="text-sm text-red-800">
                  {regionQuery.error instanceof ApiError && regionQuery.error.status === 404
                    ? 'Không tìm thấy khu vực này.'
                    : `Không tải được khu vực. ${regionQuery.error?.message ?? ''}`}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void regionQuery.refetch()}
                    className="min-h-11 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                  >
                    Thử lại
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRegion(null)}
                    className="min-h-11 rounded-md bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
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
                emptyAction={{ label: `Về ${DEFAULT_REGION_NAME}`, onClick: () => goToRegion(DEFAULT_REGION_SLUG) }}
              />
            )}
          </div>
        </aside>
      </main>
    </div>
  )
}
