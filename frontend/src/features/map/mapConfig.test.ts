import type { LatLngBoundsLiteral } from 'leaflet'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DESKTOP_MIN_WIDTH,
  MAX_BOUNDS,
  OSM_DEV_TILES,
  PANEL_WIDTH,
  VIETNAM_BOUNDS,
  getFitPadding,
  resolveTileConfig,
} from './mapConfig'

// Leaflet needs a browser `window`, so bounds are checked without it (tests run in Node).
function contains([[south, west], [north, east]]: LatLngBoundsLiteral, lat: number, lng: number) {
  return lat >= south && lat <= north && lng >= west && lng <= east
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('resolveTileConfig', () => {
  it('uses the configured provider when URL and attribution are both set', () => {
    const config = resolveTileConfig({
      VITE_MAP_TILE_URL: ' https://tiles.example.com/{z}/{x}/{y}.png ',
      VITE_MAP_TILE_ATTRIBUTION: '© OpenStreetMap contributors © CARTO',
    })

    expect(config).toEqual({
      url: 'https://tiles.example.com/{z}/{x}/{y}.png',
      attribution: '© OpenStreetMap contributors © CARTO',
    })
  })

  it('falls back to OpenStreetMap development tiles when nothing is set', () => {
    expect(resolveTileConfig({})).toEqual(OSM_DEV_TILES)
  })

  it('falls back and warns when the attribution is missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const config = resolveTileConfig({ VITE_MAP_TILE_URL: 'https://tiles.example.com/{z}/{x}/{y}.png' })

    expect(config).toEqual(OSM_DEV_TILES)
    expect(warn).toHaveBeenCalledOnce()
  })

  it('falls back and warns when the URL is missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(resolveTileConfig({ VITE_MAP_TILE_ATTRIBUTION: '© CARTO', VITE_MAP_TILE_URL: '  ' })).toEqual(
      OSM_DEV_TILES,
    )
    expect(warn).toHaveBeenCalledOnce()
  })
})

describe('VIETNAM_BOUNDS', () => {
  it.each([
    ['Hà Nội', 21.03, 105.85],
    ['TP. Hồ Chí Minh', 10.78, 106.7],
    ['Lũng Cú (cực Bắc)', 23.36, 105.32],
    ['Mũi Cà Mau (cực Nam đất liền)', 8.6, 104.72],
    ['Hoàng Sa', 16.5, 112.0],
    ['Trường Sa', 8.65, 111.92],
  ])('contains %s', (_name, lat, lng) => {
    expect(contains(VIETNAM_BOUNDS, lat, lng)).toBe(true)
  })

  it('lies inside the pan limit', () => {
    for (const [lat, lng] of VIETNAM_BOUNDS) {
      expect(contains(MAX_BOUNDS, lat, lng)).toBe(true)
    }
  })
})

describe('getFitPadding', () => {
  it('leaves room for the floating panel on desktop', () => {
    const { paddingTopLeft } = getFitPadding(1280)
    expect(paddingTopLeft[0]).toBeGreaterThan(PANEL_WIDTH)
  })

  it('leaves room for the bottom sheet on mobile', () => {
    const { paddingTopLeft, paddingBottomRight } = getFitPadding(375)
    expect(paddingTopLeft[0]).toBeLessThan(PANEL_WIDTH)
    expect(paddingBottomRight[1]).toBeGreaterThan(paddingTopLeft[1])
  })

  it('uses the given bottom sheet height on mobile and ignores it on desktop', () => {
    expect(getFitPadding(375, 400).paddingBottomRight[1]).toBe(416)
    expect(getFitPadding(1280, 400)).toEqual(getFitPadding(1280))
  })

  it('switches layout at the desktop breakpoint', () => {
    expect(getFitPadding(DESKTOP_MIN_WIDTH - 1)).not.toEqual(getFitPadding(DESKTOP_MIN_WIDTH))
  })
})
