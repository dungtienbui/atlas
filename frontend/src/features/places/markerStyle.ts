/**
 * Marker sizes and colours (UI Specification 1.0, §1 and §4.1): a `primary`
 * disc of 22px, and an `accent` disc of 34px for the selected place.
 */
export const MARKER_SIZE = 22
export const SELECTED_MARKER_SIZE = 34

export function markerSize(selected: boolean): number {
  return selected ? SELECTED_MARKER_SIZE : MARKER_SIZE
}

/** Class of the element Leaflet positions; replaces Leaflet's default white `leaflet-div-icon` box. */
export const MARKER_CLASS_NAME = 'atlas-marker'

/**
 * Inner HTML of the marker: a coloured disc. It is decorative; the accessible
 * name is set on the focusable marker element itself.
 */
export function markerHtml(selected: boolean): string {
  const colour = selected ? 'bg-orange-500' : 'bg-emerald-800'
  return `<span aria-hidden="true" class="block h-full w-full rounded-full border-2 border-white shadow-md ${colour}"></span>`
}
