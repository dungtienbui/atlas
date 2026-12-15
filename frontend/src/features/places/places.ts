/**
 * Places shown on the Explore page. The MVP starts with Ho Chi Minh City, which
 * the empty state offers as a way back (UI Specification 1.0, §5).
 */
export const DEFAULT_REGION_SLUG = 'ho-chi-minh'
export const DEFAULT_REGION_NAME = 'TP. Hồ Chí Minh'

/** Top-level region whose children are offered in the region picker and on the map. */
export const COUNTRY_REGION_SLUG = 'viet-nam'
export const COUNTRY_REGION_NAME = 'Việt Nam'

/** Regions loaded for the picker; the MVP has only a few provinces. */
export const REGIONS_PER_PAGE = 50

/** Page size of the explore list (UI Specification 1.0, §4.1). */
export const PLACES_PER_PAGE = 12

/** Zoom used when the map moves to a selected place, unless the user is already closer. */
export const PLACE_FOCUS_ZOOM = 16
