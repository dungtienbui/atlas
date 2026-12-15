/**
 * Selected-place state for the Explore page (Work Item 00017, AC03).
 *
 * One state holds the selected place, so the map marker and the list card can
 * never disagree and only one place is selected at a time. The selection is
 * mirrored to `?place=:slug` (UI Specification 1.0, §2) so a link can be shared
 * and the selection survives a reload.
 */

/** Where the last selection came from. The UI reacts differently to each one. */
export type SelectionSource = 'marker' | 'list' | 'url'

export interface SelectionState {
  slug: string | null
  source: SelectionSource | null
}

export type SelectionAction =
  | { type: 'select'; slug: string; source: SelectionSource }
  | { type: 'clear' }

export const PLACE_QUERY_PARAM = 'place'

export function initialSelection(search: string): SelectionState {
  const slug = readSelectedSlug(search)
  return slug ? { slug, source: 'url' } : { slug: null, source: null }
}

export function selectionReducer(state: SelectionState, action: SelectionAction): SelectionState {
  switch (action.type) {
    case 'select':
      if (state.slug === action.slug && state.source === action.source) {
        return state
      }
      return { slug: action.slug, source: action.source }
    case 'clear':
      return state.slug === null ? state : { slug: null, source: null }
  }
}

/** Reads `?place=` from a location search string; empty or missing means no selection. */
export function readSelectedSlug(search: string): string | null {
  const slug = new URLSearchParams(search).get(PLACE_QUERY_PARAM)?.trim()
  return slug ? slug : null
}

/**
 * Returns the URL (path, query and hash) with `?place=` set to the slug, or
 * removed when the slug is null. Other query parameters are kept.
 */
export function withSelectedSlug(
  location: { pathname: string; search: string; hash: string },
  slug: string | null,
): string {
  const params = new URLSearchParams(location.search)
  if (slug) {
    params.set(PLACE_QUERY_PARAM, slug)
  } else {
    params.delete(PLACE_QUERY_PARAM)
  }
  const query = params.toString()
  return `${location.pathname}${query ? `?${query}` : ''}${location.hash}`
}

/** Whether the map should move to the selected place: not when the user just clicked its marker. */
export function shouldFocusMap(state: SelectionState): boolean {
  return state.slug !== null && state.source !== 'marker'
}

/** Whether the list should scroll the selected card into view: not when the user just clicked the card. */
export function shouldScrollList(state: SelectionState): boolean {
  return state.slug !== null && state.source !== 'list'
}
