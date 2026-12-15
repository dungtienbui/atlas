/**
 * Links from the CMS to the public site (frontend_client). In production both
 * apps share one origin, so the base is empty; in development the public site
 * runs on another port (VITE_PUBLIC_SITE_URL, e.g. http://localhost:5173).
 */
export const PUBLIC_SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL ?? '').replace(/\/+$/, '')

export function placePath(slug: string): string {
  return `${PUBLIC_SITE_URL}/places/${encodeURIComponent(slug)}`
}

export function articlePath(slug: string): string {
  return `${PUBLIC_SITE_URL}/articles/${encodeURIComponent(slug)}`
}

export function homePath(): string {
  return `${PUBLIC_SITE_URL}/`
}
