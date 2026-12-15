/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Laravel API, without trailing slash, e.g. http://localhost:8000/api/v1 */
  readonly VITE_API_BASE_URL: string
  /** Map tile URL template, e.g. https://{s}.example.com/{z}/{x}/{y}.png. Unset: public OSM tiles (dev only). */
  readonly VITE_MAP_TILE_URL?: string
  /** HTML attribution required by the tile provider. Must be set together with VITE_MAP_TILE_URL. */
  readonly VITE_MAP_TILE_ATTRIBUTION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
