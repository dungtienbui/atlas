/** Tabs of the place drawer (layout B): overview, detail articles, sources. */
export const PLACE_TABS = ['overview', 'articles', 'sources'] as const

export type PlaceTab = (typeof PLACE_TABS)[number]

/** Tab label; the articles tab shows the number of detail articles once it is known. */
export function placeTabLabel(tab: PlaceTab, detailTotal: number | undefined): string {
  switch (tab) {
    case 'overview':
      return 'Tổng quan'
    case 'articles':
      return detailTotal === undefined ? 'Bài viết' : `Bài viết (${detailTotal})`
    case 'sources':
      return 'Nguồn'
  }
}
