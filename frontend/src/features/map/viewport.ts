/**
 * Viewport helpers for `GET /api/v1/places?bbox=` (Work Item 00027).
 */

/** Debounce after the map stops moving before the list is fetched again (UI Spec §4.1). */
export const VIEWPORT_DEBOUNCE_MS = 300

/** Decimals kept in the bbox: about 11 m, so tiny moves do not change the query key. */
const BBOX_DECIMALS = 4

interface BoundsLike {
  getSouth(): number
  getWest(): number
  getNorth(): number
  getEast(): number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** "south,west,north,east" for the API, rounded and clamped to valid ranges. */
export function boundsToBbox(bounds: BoundsLike): string {
  const south = clamp(bounds.getSouth(), -90, 90)
  const north = clamp(bounds.getNorth(), -90, 90)
  const west = clamp(bounds.getWest(), -180, 180)
  const east = clamp(bounds.getEast(), -180, 180)
  return [south, west, north, east].map((value) => value.toFixed(BBOX_DECIMALS)).join(',')
}
