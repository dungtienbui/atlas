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
    <div className="leaflet-top leaflet-right atlas-reset-control">
      <div className="leaflet-control">
        <button
          ref={ref}
          type="button"
          onClick={() => {
            map.fitBounds(VIETNAM_BOUNDS, getFitPadding(window.innerWidth))
            onReset?.()
          }}
          className="min-h-11 rounded-[10px] bg-surface-raised px-3.5 text-sm font-semibold text-ink shadow-float hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
    <div className="atlas-map relative h-full w-full bg-surface-sunken">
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
          className="pointer-events-none absolute top-20 left-1/2 z-[1000] -translate-x-1/2 rounded-[10px] bg-accent-tint px-3 py-2 text-sm text-accent-ink shadow-float lg:left-[calc(50%+212px)]"
        >
          Không tải được một phần bản đồ nền. Kiểm tra kết nối mạng.
        </div>
      )}
    </div>
  )
}
