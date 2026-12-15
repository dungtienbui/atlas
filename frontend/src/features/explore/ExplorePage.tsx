import { HealthStatus } from '../health/HealthStatus'
import { MapView } from '../map/MapView'

/**
 * Explore page, layout B (UI Specification 1.0, §3.1, §4.1, §4.2):
 * full-screen map with a floating panel on desktop and a bottom sheet on mobile.
 * The panel is a placeholder until places are loaded from the API.
 */
export function ExplorePage() {
  return (
    <div className="flex h-dvh flex-col bg-slate-50">
      <header className="z-[1100] flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4 lg:px-6">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Atlas</h1>
      </header>

      <main className="relative min-h-0 flex-1">
        <MapView />

        <aside
          aria-label="Khám phá"
          className="absolute inset-x-0 bottom-0 z-[1000] flex h-28 flex-col gap-2 overflow-y-auto rounded-t-2xl bg-white p-4 shadow-lg lg:inset-x-auto lg:top-4 lg:bottom-4 lg:left-4 lg:h-auto lg:w-[400px] lg:rounded-2xl"
        >
          <div className="mx-auto h-1 w-10 shrink-0 rounded-full bg-slate-300 lg:hidden" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-900">Việt Nam</p>
          <p className="text-sm text-slate-600">Danh sách địa điểm sẽ hiển thị tại đây.</p>
          <HealthStatus />
        </aside>
      </main>
    </div>
  )
}
