import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { listPlaces } from '../../lib/api'
import { MapView } from '../map/MapView'
import { DEFAULT_SHEET_LEVEL, SHEET_LEVEL_LABEL, nextSheetLevel, type SheetLevel } from '../places/bottomSheet'
import { PlaceList } from '../places/PlaceList'
import { PlaceMarkers } from '../places/PlaceMarkers'
import { DEFAULT_REGION_NAME, DEFAULT_REGION_SLUG, PLACES_PER_PAGE } from '../places/places'
import type { SelectionSource } from '../places/selection'
import { usePlaceSelection } from '../places/usePlaceSelection'

const SHEET_HEIGHT_CLASS: Record<SheetLevel, string> = {
  collapsed: 'h-28',
  half: 'h-1/2',
  full: 'h-[calc(100%-1rem)]',
}

/**
 * Explore page, layout B (UI Specification 1.0, §3.1, §4.1, §4.2): full-screen
 * map with a floating panel on desktop and a bottom sheet on mobile. Markers and
 * the list show the published places of Ho Chi Minh City and share one selected
 * place (Work Item 00017).
 */
export function ExplorePage() {
  const [page, setPage] = useState(1)
  const [sheetLevel, setSheetLevel] = useState<SheetLevel>(DEFAULT_SHEET_LEVEL)
  const { selection, select } = usePlaceSelection()

  const placesQuery = useQuery({
    queryKey: ['places', { region: DEFAULT_REGION_SLUG, page, perPage: PLACES_PER_PAGE }],
    queryFn: ({ signal }) => listPlaces({ region: DEFAULT_REGION_SLUG, page, perPage: PLACES_PER_PAGE }, signal),
    placeholderData: keepPreviousData,
  })

  const places = placesQuery.data?.data
  const meta = placesQuery.data?.meta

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

  const countLabel = meta ? `${meta.total} địa điểm` : 'Địa điểm'

  return (
    <div className="flex h-dvh flex-col bg-slate-50">
      <header className="z-[1100] flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4 lg:px-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Atlas</h1>
      </header>

      <main className="relative min-h-0 flex-1">
        <MapView>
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
            <div>
              <p className="text-sm text-slate-600">Việt Nam › {DEFAULT_REGION_NAME}</p>
              <p className="hidden text-sm font-semibold text-slate-900 lg:block">{countLabel}</p>
            </div>
            <PlaceList
              places={places}
              page={meta?.current_page ?? page}
              lastPage={meta?.last_page ?? 1}
              isPending={placesQuery.isPending}
              isFetching={placesQuery.isFetching}
              error={placesQuery.error}
              selection={selection}
              onSelect={selectFromList}
              onRetry={() => void placesQuery.refetch()}
              onPageChange={setPage}
            />
          </div>
        </aside>
      </main>
    </div>
  )
}
