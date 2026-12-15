import type { LatLngBoundsLiteral, PointTuple } from 'leaflet'

/**
 * Map settings for the Explore page (Work Item 00009).
 * Tile provider rules: Architecture Specification v1.0, section 12.1.
 */

/**
 * Bounding box that shows the whole of Vietnam: the mainland plus the
 * Hoang Sa (Paracel) and Truong Sa (Spratly) archipelagos.
 * Mainland: about 8.2–23.4°N, 102.1–109.5°E. Truong Sa reaches about 6.5°N, 117.8°E.
 */
export const VIETNAM_BOUNDS: LatLngBoundsLiteral = [
  [6.5, 102.1],
  [23.4, 117.8],
]

/** Panning stops outside this box so the user cannot lose the map. */
export const MAX_BOUNDS: LatLngBoundsLiteral = [
  [-5, 90],
  [32, 130],
]

export const MIN_ZOOM = 4
export const MAX_ZOOM = 18

/** Width (px) from which the desktop layout with the floating panel is used (UI Spec §1). */
export const DESKTOP_MIN_WIDTH = 1024

/** Width of the floating Explore panel on desktop (UI Spec §3.1). */
export const PANEL_WIDTH = 400

/** Height of the collapsed bottom sheet on mobile. */
export const SHEET_HEIGHT = 112

const EDGE = 16

/**
 * Padding used when fitting Vietnam or a place into the viewport, so it is not
 * hidden behind the panel (desktop) or the bottom sheet (mobile).
 * `sheetHeight` is the part of the map the mobile bottom sheet covers.
 */
export function getFitPadding(
  viewportWidth: number,
  sheetHeight: number = SHEET_HEIGHT,
): {
  paddingTopLeft: PointTuple
  paddingBottomRight: PointTuple
} {
  if (viewportWidth >= DESKTOP_MIN_WIDTH) {
    return {
      paddingTopLeft: [PANEL_WIDTH + 2 * EDGE, EDGE],
      paddingBottomRight: [EDGE, EDGE],
    }
  }
  return {
    paddingTopLeft: [EDGE, EDGE],
    paddingBottomRight: [EDGE, sheetHeight + EDGE],
  }
}

export interface TileConfig {
  url: string
  attribution: string
}

/** Public OpenStreetMap tiles: local development only (OSMF Tile Usage Policy). */
export const OSM_DEV_TILES: TileConfig = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}

interface TileEnv {
  VITE_MAP_TILE_URL?: string
  VITE_MAP_TILE_ATTRIBUTION?: string
}

/**
 * Reads the tile URL and attribution from the environment.
 * Both values must be set together; otherwise the public OSM tiles are used,
 * so a provider is never shown without its attribution.
 */
export function resolveTileConfig(env: TileEnv): TileConfig {
  const url = env.VITE_MAP_TILE_URL?.trim() ?? ''
  const attribution = env.VITE_MAP_TILE_ATTRIBUTION?.trim() ?? ''

  if (url && attribution) {
    return { url, attribution }
  }

  if (url || attribution) {
    console.warn(
      'VITE_MAP_TILE_URL and VITE_MAP_TILE_ATTRIBUTION must be set together. Falling back to OpenStreetMap development tiles.',
    )
  }

  return OSM_DEV_TILES
}
