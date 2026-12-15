/**
 * Places shown on the Explore page. The MVP starts with Ho Chi Minh City; region
 * switching and viewport (bbox) filtering are separate Work Items.
 */
export const DEFAULT_REGION_SLUG = 'ho-chi-minh'
export const DEFAULT_REGION_NAME = 'TP. Hồ Chí Minh'

/** Page size of the explore list (UI Specification 1.0, §4.1). */
export const PLACES_PER_PAGE = 12

/** Zoom used when the map moves to a selected place, unless the user is already closer. */
export const PLACE_FOCUS_ZOOM = 16
