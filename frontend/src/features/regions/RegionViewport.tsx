import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type { Region } from '../../lib/api'
import { DESKTOP_MIN_WIDTH, VIETNAM_BOUNDS, getFitPadding } from '../map/mapConfig'
import { sheetCoverHeight, type SheetLevel } from '../places/bottomSheet'

/** Where the map should be for the current route: the whole country, or one region. */
export type RegionView = { kind: 'country' } | { kind: 'region'; region: Region }

interface RegionViewportProps {
  /** Null while the region is still loading. */
  view: RegionView | null
  /** Changing this moves the map to the same view again (for example "Về TP. Hồ Chí Minh"). */
  refocusToken: number
  sheetLevel: SheetLevel
  /** Called once the map shows the view for the first time. */
  onReady: () => void
}

function viewKey(view: RegionView, token: number): string {
  return `${view.kind === 'country' ? 'country' : view.region.slug}#${token}`
}

/**
 * Moves the map to the region of the route (Work Item 00027, AC02): to the
 * region's center and default zoom, or to the whole of Vietnam. The region
 * center is placed in the middle of the part of the map that the panel
 * (desktop) or bottom sheet (mobile) does not cover.
 *
 * The first view after loading is set without animation, so a place selected
 * from the URL can then be focused without the two moves racing. Later
 * changes fly to the new view.
 */
export function RegionViewport({ view, refocusToken, sheetLevel, onReady }: RegionViewportProps) {
  const map = useMap()
  const shownKey = useRef<string | null>(null)

  useEffect(() => {
    if (!view) {
      return
    }
    const key = viewKey(view, refocusToken)
    if (shownKey.current === key) {
      return
    }
    const isFirst = shownKey.current === null
    shownKey.current = key

    const width = window.innerWidth
    const isDesktop = width >= DESKTOP_MIN_WIDTH
    const padding = getFitPadding(width, isDesktop ? undefined : sheetCoverHeight(sheetLevel, map.getSize().y))

    if (view.kind === 'country') {
      // The map is created showing Vietnam, so there is nothing to do on first load.
      if (!isFirst) {
        map.flyToBounds(VIETNAM_BOUNDS, { ...padding, duration: 0.8 })
      }
    } else {
      const zoom = view.region.default_zoom
      const center: [number, number] = [view.region.center.latitude, view.region.center.longitude]
      // Shift the map center so the region center lands in the middle of the uncovered area.
      const dx = (padding.paddingTopLeft[0] - padding.paddingBottomRight[0]) / 2
      const dy = (padding.paddingTopLeft[1] - padding.paddingBottomRight[1]) / 2
      const target = map.unproject(map.project(center, zoom).subtract([dx, dy]), zoom)

      if (isFirst) {
        map.setView(target, zoom, { animate: false })
      } else {
        map.flyTo(target, zoom, { duration: 0.8 })
      }
    }

    if (isFirst) {
      onReady()
    }
  }, [map, view, refocusToken, sheetLevel, onReady])

  return null
}
