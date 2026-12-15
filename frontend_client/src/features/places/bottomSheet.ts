/**
 * Mobile bottom sheet levels (UI Specification 1.0, §4.2): collapsed shows only
 * the "[N] địa điểm" title, half is the default, full covers the map.
 */
export type SheetLevel = 'collapsed' | 'half' | 'full'

export const DEFAULT_SHEET_LEVEL: SheetLevel = 'half'

/** Height of the collapsed sheet in px (title and handle only). */
export const COLLAPSED_SHEET_HEIGHT = 112

/** Tapping the title cycles collapsed → half → full → collapsed. */
export function nextSheetLevel(level: SheetLevel): SheetLevel {
  switch (level) {
    case 'collapsed':
      return 'half'
    case 'half':
      return 'full'
    case 'full':
      return 'collapsed'
  }
}

/** Height in px of the map area hidden by the sheet, given the height of the map area. */
export function sheetCoverHeight(level: SheetLevel, containerHeight: number): number {
  switch (level) {
    case 'collapsed':
      return COLLAPSED_SHEET_HEIGHT
    case 'half':
      return Math.round(containerHeight / 2)
    case 'full':
      return containerHeight
  }
}

export const SHEET_LEVEL_LABEL: Record<SheetLevel, string> = {
  collapsed: 'Mở rộng danh sách',
  half: 'Mở toàn màn hình',
  full: 'Thu gọn danh sách',
}
