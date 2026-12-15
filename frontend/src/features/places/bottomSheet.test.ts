import { describe, expect, it } from 'vitest'
import { COLLAPSED_SHEET_HEIGHT, DEFAULT_SHEET_LEVEL, nextSheetLevel, sheetCoverHeight } from './bottomSheet'

describe('bottom sheet', () => {
  it('opens at half height by default', () => {
    expect(DEFAULT_SHEET_LEVEL).toBe('half')
  })

  it('cycles collapsed → half → full → collapsed', () => {
    expect(nextSheetLevel('collapsed')).toBe('half')
    expect(nextSheetLevel('half')).toBe('full')
    expect(nextSheetLevel('full')).toBe('collapsed')
  })

  it('reports how much of the map each level covers', () => {
    expect(sheetCoverHeight('collapsed', 800)).toBe(COLLAPSED_SHEET_HEIGHT)
    expect(sheetCoverHeight('half', 801)).toBe(401)
    expect(sheetCoverHeight('full', 800)).toBe(800)
  })
})
