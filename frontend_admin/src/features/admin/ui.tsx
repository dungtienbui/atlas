import type { ReactNode } from 'react'
import { ApiError } from '../../lib/api'
import type { PublishStatus } from '../../lib/adminApi'
import { STATUS_LABEL } from './cms'
import { BUTTON } from './styles'

export const INPUT =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-800 disabled:bg-slate-100'

interface FieldProps {
  label: string
  htmlFor: string
  errors?: string[]
  hint?: ReactNode
  children: ReactNode
}

/** Label, control, hint and the field's 422 messages. */
export function Field({ label, htmlFor, errors, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-800">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {errors?.map((message) => (
        <p key={message} className="text-xs text-red-700">
          {message}
        </p>
      ))}
    </div>
  )
}

export function StatusBadge({ status }: { status: PublishStatus }) {
  const style = status === 'published' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{STATUS_LABEL[status]}</span>
}

/** Error banner; for 422 it also lists errors of fields that have no control on screen. */
export function ErrorBanner({ error, shownFields = [] }: { error: unknown; shownFields?: string[] }) {
  if (!error) return null
  const message = error instanceof Error ? error.message : 'Đã có lỗi xảy ra.'
  const other =
    error instanceof ApiError && error.body?.errors
      ? Object.entries(error.body.errors).filter(([field]) => !shownFields.includes(field.split('.')[0]))
      : []
  return (
    <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">
      <p>{message}</p>
      {other.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {other.flatMap(([field, messages]) =>
            messages.map((m) => (
              <li key={`${field}${m}`}>
                {field}: {m}
              </li>
            )),
          )}
        </ul>
      )}
    </div>
  )
}

export function PageTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-slate-900">{children}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Pager({ page, lastPage, onPage }: { page: number; lastPage: number; onPage: (page: number) => void }) {
  if (lastPage <= 1) return null
  return (
    <nav aria-label="Phân trang" className="flex items-center gap-2 text-sm">
      <button type="button" className={BUTTON.secondary} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Trước
      </button>
      <span>
        Trang {page}/{lastPage}
      </span>
      <button type="button" className={BUTTON.secondary} disabled={page >= lastPage} onClick={() => onPage(page + 1)}>
        Sau
      </button>
    </nav>
  )
}
