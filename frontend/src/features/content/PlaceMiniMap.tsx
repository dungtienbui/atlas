import 'leaflet/dist/leaflet.css'
import { divIcon } from 'leaflet'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import { MAX_ZOOM, resolveTileConfig } from '../map/mapConfig'
import { MARKER_CLASS_NAME, markerHtml, markerSize } from '../places/markerStyle'
import { PLACE_FOCUS_ZOOM } from '../places/places'

const tileConfig = resolveTileConfig(import.meta.env)
const size = markerSize(true)
const icon = divIcon({
  className: MARKER_CLASS_NAME,
  html: markerHtml(true),
  iconSize: [size, size],
  iconAnchor: [size / 2, size / 2],
})

/** Small static map of one place, with the selected (accent) marker (UI Specification 1.0, §4.3). */
export function PlaceMiniMap({ name, latitude, longitude }: { name: string; latitude: number; longitude: number }) {
  return (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-200">
      <MapContainer
        center={[latitude, longitude]}
        zoom={PLACE_FOCUS_ZOOM}
        maxZoom={MAX_ZOOM}
        scrollWheelZoom={false}
        dragging={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        keyboard={false}
        zoomControl={false}
        className="h-full w-full"
        aria-label={`Vị trí của ${name} trên bản đồ`}
      >
        <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} maxZoom={MAX_ZOOM} />
        <Marker position={[latitude, longitude]} icon={icon} title={name} interactive={false} keyboard={false} />
      </MapContainer>
    </div>
  )
}
