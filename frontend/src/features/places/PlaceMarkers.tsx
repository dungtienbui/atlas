import { divIcon, latLngBounds, type Marker as LeafletMarker } from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Marker, Popup, useMap } from 'react-leaflet'
import { AppLink } from '../../app/AppLink'
import { placePath } from '../../app/routes'
import type { PlaceSummary } from '../../lib/api'
import { DESKTOP_MIN_WIDTH, getFitPadding } from '../map/mapConfig'
import { sheetCoverHeight, type SheetLevel } from './bottomSheet'
import { MARKER_CLASS_NAME, markerHtml, markerSize } from './markerStyle'
import { PLACE_FOCUS_ZOOM } from './places'
import { shouldFocusMap, type SelectionState } from './selection'

const icons = {
  default: createIcon(false),
  selected: createIcon(true),
}

function createIcon(selected: boolean) {
  const size = markerSize(selected)
  return divIcon({
    className: MARKER_CLASS_NAME,
    html: markerHtml(selected),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

/** Quick view of the selected place over the map (layout B): image, kicker, name, short description. */
function QuickView({ place }: { place: PlaceSummary }) {
  const [imageFailed, setImageFailed] = useState(false)
  const category = place.categories[0]?.name
  const cover = place.cover

  return (
    <div className="flex gap-3.5">
      {cover && !imageFailed ? (
        <img
          src={cover.url}
          alt={cover.alt_text ?? ''}
          onError={() => setImageFailed(true)}
          className="size-24 shrink-0 rounded-[10px] bg-surface-sunken object-cover"
        />
      ) : (
        <div className="size-24 shrink-0 rounded-[10px] bg-surface-sunken" aria-hidden="true" />
      )}
      <div className="flex min-w-0 flex-col gap-1 pr-4">
        {category && (
          <p className="m-0! text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">{category}</p>
        )}
        <p className="m-0! text-lg leading-6 font-bold text-ink">{place.name}</p>
        <p className="m-0! line-clamp-2 text-[13px] leading-[1.4] text-ink-muted">{place.short_description}</p>
        <AppLink
          href={placePath(place.slug)}
          className="mt-1 self-start rounded text-sm font-semibold text-primary! underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Mở chi tiết →
        </AppLink>
      </div>
    </div>
  )
}

interface PlaceMarkerProps {
  place: PlaceSummary
  selected: boolean
  onSelect: (slug: string) => void
}

function PlaceMarker({ place, selected, onSelect }: PlaceMarkerProps) {
  const ref = useRef<LeafletMarker>(null)
  useEffect(() => {
    // Leaflet makes the marker a focusable role="button"; give it a spoken name and state.
    const element = ref.current?.getElement()
    element?.setAttribute('aria-label', place.name)
    element?.setAttribute('aria-pressed', String(selected))
  }, [place.name, selected])

  useEffect(() => {
    if (selected) {
      ref.current?.openPopup()
    }
  }, [selected])

  const eventHandlers = useMemo(() => ({ click: () => onSelect(place.slug) }), [onSelect, place.slug])

  return (
    <Marker
      ref={ref}
      position={[place.coordinates.latitude, place.coordinates.longitude]}
      icon={selected ? icons.selected : icons.default}
      title={place.name}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={eventHandlers}
    >
      <Popup autoPan={false} className="atlas-popup" minWidth={280} maxWidth={360}>
        <QuickView place={place} />
      </Popup>
    </Marker>
  )
}

interface PlaceMarkersProps {
  places: PlaceSummary[]
  selection: SelectionState
  sheetLevel: SheetLevel
  onSelect: (slug: string) => void
}

/**
 * Markers of the places in the explore list (Work Item 00017). Selecting a
 * place from the list or the URL moves the map to it, kept clear of the panel
 * (desktop) or the bottom sheet (mobile).
 */
export function PlaceMarkers({ places, selection, sheetLevel, onSelect }: PlaceMarkersProps) {
  const map = useMap()
  const focused = useRef<SelectionState | null>(null)

  useEffect(() => {
    if (selection.slug === null || focused.current === selection) {
      return
    }
    const place = places.find((p) => p.slug === selection.slug)
    if (!place) {
      return
    }
    focused.current = selection

    const width = window.innerWidth
    const isDesktop = width >= DESKTOP_MIN_WIDTH
    const padding = getFitPadding(width, isDesktop ? undefined : sheetCoverHeight(sheetLevel, map.getSize().y))
    const point: [number, number] = [place.coordinates.latitude, place.coordinates.longitude]

    if (shouldFocusMap(selection)) {
      map.flyToBounds(latLngBounds([point, point]), {
        ...padding,
        maxZoom: Math.max(map.getZoom(), PLACE_FOCUS_ZOOM),
        duration: 0.8,
      })
    } else if (!isDesktop) {
      // A clicked marker stays where it is, unless the bottom sheet now covers it.
      map.panInside(point, padding)
    }
  }, [map, places, selection, sheetLevel])

  return places.map((place) => (
    <PlaceMarker key={place.slug} place={place} selected={place.slug === selection.slug} onSelect={onSelect} />
  ))
}
