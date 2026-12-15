import { useQuery } from '@tanstack/react-query'
import { getHealth } from '../../lib/api'

export function HealthStatus() {
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => getHealth(signal),
    retry: false,
  })

  let badge: { label: string; className: string; detail: string }
  if (isPending) {
    badge = {
      label: 'Đang kiểm tra…',
      className: 'bg-slate-100 text-slate-700',
      detail: 'Đang gọi GET /api/v1/health',
    }
  } else if (error) {
    badge = {
      label: 'Lỗi',
      className: 'bg-red-100 text-red-800',
      detail: error.message,
    }
  } else {
    badge = {
      label: 'Hoạt động',
      className: 'bg-emerald-100 text-emerald-800',
      detail: `API: ${data.data.status} · Database: ${data.data.database}`,
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">Trạng thái hệ thống</h2>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${badge.className}`}
          data-testid="health-badge"
        >
          {badge.label}
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-600">{badge.detail}</p>
      <button
        type="button"
        onClick={() => void refetch()}
        disabled={isFetching}
        className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
      >
        {isFetching ? 'Đang kiểm tra…' : 'Kiểm tra lại'}
      </button>
    </section>
  )
}
