/** Shared Tailwind classes and formatting of the CMS. */

const BUTTON_BASE =
  'inline-flex min-h-10 items-center justify-center gap-1 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:opacity-50'

export const BUTTON = {
  primary: `${BUTTON_BASE} bg-emerald-800 text-white hover:bg-emerald-900`,
  secondary: `${BUTTON_BASE} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50`,
  danger: `${BUTTON_BASE} border border-red-300 bg-white text-red-700 hover:bg-red-50`,
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
}
