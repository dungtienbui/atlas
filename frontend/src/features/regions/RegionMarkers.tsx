import { divIcon, type Marker as LeafletMarker } from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { Marker } from 'react-leaflet'
import type { Region } from '../../lib/api'

/** Class of the element Leaflet positions for a region label. */
export const REGION_MARKER_CLASS_NAME = 'atlas-region-marker'

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function regionIcon(name: string) {
  return divIcon({
    className: REGION_MARKER_CLASS_NAME,
    html: `<span aria-hidden="true" class="inline-flex min-h-11 -translate-x-1/2 -translate-y-1/2 items-center whitespace-nowrap rounded-full border-2 border-white bg-emerald-800 px-4 text-sm font-semibold text-white shadow-md">${escapeHtml(name)}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function RegionMarker({ region, onSelect }: { region: Region; onSelect: (slug: string) => void }) {
  const ref = useRef<LeafletMarker>(null)
  const icon = useMemo(() => regionIcon(region.name), [region.name])
  const eventHandlers = useMemo(() => ({ click: () => onSelect(region.slug) }), [onSelect, region.slug])

  useEffect(() => {
    // Leaflet makes the marker a focusable role="button"; give it a spoken name.
    ref.current?.getElement()?.setAttribute('aria-label', `Khám phá ${region.name}`)
  }, [region.name])

  return (
    <Marker
      ref={ref}
      position={[region.center.latitude, region.center.longitude]}
      icon={icon}
      title={`Khám phá ${region.name}`}
      zIndexOffset={-1000}
      eventHandlers={eventHandlers}
    />
  )
}

/**
 * Clickable region labels on the Vietnam view, so a region such as Ho Chi Minh
 * City can be chosen from the map (Work Item 00027).
 */
export function RegionMarkers({ regions, onSelect }: { regions: Region[]; onSelect: (slug: string) => void }) {
  return regions.map((region) => <RegionMarker key={region.slug} region={region} onSelect={onSelect} />)
}
