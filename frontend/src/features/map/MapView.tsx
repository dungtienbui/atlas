import 'leaflet/dist/leaflet.css'
import { DomEvent } from 'leaflet'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import {
  MAX_BOUNDS,
  MAX_ZOOM,
  MIN_ZOOM,
  VIETNAM_BOUNDS,
  getFitPadding,
  resolveTileConfig,
} from './mapConfig'

const tileConfig = resolveTileConfig(import.meta.env)

function ResetViewButton({ onReset }: { onReset?: () => void }) {
  const map = useMap()
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Keep clicks and scrolls on the button from reaching the map.
    if (ref.current) {
      DomEvent.disableClickPropagation(ref.current)
      DomEvent.disableScrollPropagation(ref.current)
    }
  }, [])

  return (
    <div className="leaflet-top leaflet-right" style={{ top: 88 }}>
      <div className="leaflet-control">
        <button
          ref={ref}
          type="button"
          onClick={() => {
            map.fitBounds(VIETNAM_BOUNDS, getFitPadding(window.innerWidth))
            onReset?.()
          }}
          className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
        >
          Về toàn Việt Nam
        </button>
      </div>
    </div>
  )
}

/**
 * Explore map. `children` are rendered inside the map (for example place markers).
 * `onResetView` is called after "Về toàn Việt Nam" fits the map to Vietnam.
 */
export function MapView({ children, onResetView }: { children?: ReactNode; onResetView?: () => void }) {
  const [tileError, setTileError] = useState(false)
  const boundsOptions = useMemo(() => getFitPadding(window.innerWidth), [])

  return (
    <div className="relative h-full w-full bg-slate-200">
      <MapContainer
        bounds={VIETNAM_BOUNDS}
        boundsOptions={boundsOptions}
        maxBounds={MAX_BOUNDS}
        maxBoundsViscosity={1}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
        worldCopyJump={false}
        className="h-full w-full"
        aria-label="Bản đồ Việt Nam"
      >
        <TileLayer
          url={tileConfig.url}
          attribution={tileConfig.attribution}
          maxZoom={MAX_ZOOM}
          eventHandlers={{
            tileerror: () => setTileError(true),
            load: () => setTileError(false),
          }}
        />
        <ZoomControl position="topright" />
        <ResetViewButton onReset={onResetView} />
        {children}
      </MapContainer>

      {tileError && (
        <div
          role="status"
          className="pointer-events-none absolute top-20 left-1/2 z-[1000] -translate-x-1/2 rounded-md bg-amber-100 px-3 py-2 text-sm text-amber-900 shadow lg:left-[calc(50%+208px)]"
        >
          Không tải được một phần bản đồ nền. Kiểm tra kết nối mạng.
        </div>
      )}
    </div>
  )
}
