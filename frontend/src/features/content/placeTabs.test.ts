import { describe, expect, it } from 'vitest'
import { PLACE_TABS, placeTabLabel } from './placeTabs'

describe('place drawer tabs', () => {
  it('lists overview, articles and sources in that order', () => {
    expect(PLACE_TABS).toEqual(['overview', 'articles', 'sources'])
  })

  it('shows the number of detail articles once it is known', () => {
    expect(placeTabLabel('overview', 4)).toBe('Tổng quan')
    expect(placeTabLabel('articles', undefined)).toBe('Bài viết')
    expect(placeTabLabel('articles', 4)).toBe('Bài viết (4)')
    expect(placeTabLabel('articles', 0)).toBe('Bài viết (0)')
    expect(placeTabLabel('sources', 4)).toBe('Nguồn')
  })
})
