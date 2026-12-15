/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Laravel API, without trailing slash, e.g. http://localhost:8000/api/v1 */
  readonly VITE_API_BASE_URL: string
  /** Origin of the public site (frontend_client), without trailing slash. Empty: same origin as the CMS. */
  readonly VITE_PUBLIC_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
