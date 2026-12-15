import { describe, expect, it } from 'vitest'
import { MARKER_SIZE, SELECTED_MARKER_SIZE, markerHtml, markerSize } from './markerStyle'

describe('marker style', () => {
  it('uses a 22px primary disc and a 34px accent disc when selected (UI Spec §4.1)', () => {
    expect(MARKER_SIZE).toBe(22)
    expect(SELECTED_MARKER_SIZE).toBe(34)
    expect(markerSize(false)).toBe(22)
    expect(markerSize(true)).toBe(34)
    expect(markerHtml(false)).toContain('bg-emerald-800')
    expect(markerHtml(true)).toContain('bg-orange-500')
  })

  it('hides the decorative disc from assistive technology', () => {
    expect(markerHtml(true)).toContain('aria-hidden="true"')
  })
})
