import { describe, expect, it } from 'vitest'
import {
  initialSelection,
  readSelectedSlug,
  selectionReducer,
  shouldFocusMap,
  shouldScrollList,
  withSelectedSlug,
  type SelectionState,
} from './selection'

const none: SelectionState = { slug: null, source: null }

describe('selectionReducer', () => {
  it('selects a place from a marker', () => {
    expect(selectionReducer(none, { type: 'select', slug: 'dinh-doc-lap', source: 'marker' })).toEqual({
      slug: 'dinh-doc-lap',
      source: 'marker',
    })
  })

  it('keeps only one selected place: a new selection replaces the previous one', () => {
    const first = selectionReducer(none, { type: 'select', slug: 'dinh-doc-lap', source: 'marker' })
    const second = selectionReducer(first, { type: 'select', slug: 'nha-tho-duc-ba-sai-gon', source: 'list' })
    expect(second).toEqual({ slug: 'nha-tho-duc-ba-sai-gon', source: 'list' })
  })

  it('returns the same state when the same place is selected again from the same source', () => {
    const state = selectionReducer(none, { type: 'select', slug: 'dinh-doc-lap', source: 'list' })
    expect(selectionReducer(state, { type: 'select', slug: 'dinh-doc-lap', source: 'list' })).toBe(state)
  })

  it('records the new source when the same place is picked elsewhere', () => {
    const state = selectionReducer(none, { type: 'select', slug: 'dinh-doc-lap', source: 'marker' })
    expect(selectionReducer(state, { type: 'select', slug: 'dinh-doc-lap', source: 'list' })).toEqual({
      slug: 'dinh-doc-lap',
      source: 'list',
    })
  })

  it('clears the selection', () => {
    const state = selectionReducer(none, { type: 'select', slug: 'dinh-doc-lap', source: 'url' })
    expect(selectionReducer(state, { type: 'clear' })).toEqual(none)
    expect(selectionReducer(none, { type: 'clear' })).toBe(none)
  })
})

describe('map and list reactions', () => {
  it('moves the map for list and URL selections, not for a clicked marker', () => {
    expect(shouldFocusMap({ slug: 'a', source: 'list' })).toBe(true)
    expect(shouldFocusMap({ slug: 'a', source: 'url' })).toBe(true)
    expect(shouldFocusMap({ slug: 'a', source: 'marker' })).toBe(false)
    expect(shouldFocusMap(none)).toBe(false)
  })

  it('scrolls the list for marker and URL selections, not for a clicked card', () => {
    expect(shouldScrollList({ slug: 'a', source: 'marker' })).toBe(true)
    expect(shouldScrollList({ slug: 'a', source: 'url' })).toBe(true)
    expect(shouldScrollList({ slug: 'a', source: 'list' })).toBe(false)
    expect(shouldScrollList(none)).toBe(false)
  })
})

describe('URL state', () => {
  it('reads ?place= and ignores an empty value', () => {
    expect(readSelectedSlug('?place=cho-ben-thanh')).toBe('cho-ben-thanh')
    expect(readSelectedSlug('?place=')).toBeNull()
    expect(readSelectedSlug('')).toBeNull()
  })

  it('starts from the URL selection', () => {
    expect(initialSelection('?place=dinh-doc-lap')).toEqual({ slug: 'dinh-doc-lap', source: 'url' })
    expect(initialSelection('?foo=1')).toEqual(none)
  })

  it('sets and removes ?place= while keeping other parameters and the hash', () => {
    const location = { pathname: '/explore/ho-chi-minh', search: '?category=history', hash: '#map' }
    expect(withSelectedSlug(location, 'dinh-doc-lap')).toBe(
      '/explore/ho-chi-minh?category=history&place=dinh-doc-lap#map',
    )
    expect(withSelectedSlug({ ...location, search: '?place=dinh-doc-lap' }, null)).toBe('/explore/ho-chi-minh#map')
  })
})
