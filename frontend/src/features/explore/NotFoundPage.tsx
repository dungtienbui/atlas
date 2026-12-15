import { AppLink } from '../../app/AppLink'

/** 404 page for unknown routes (UI Specification 1.0, §2 and §5). */
export function NotFoundPage() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-surface p-4 text-center">
      <h1 className="text-2xl font-bold text-ink">Không tìm thấy</h1>
      <p className="text-sm text-ink-muted">Trang bạn tìm không tồn tại hoặc đã bị chuyển đi.</p>
      <AppLink
        href="/"
        className="inline-flex min-h-11 items-center rounded-[10px] bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Về trang khám phá
      </AppLink>
    </main>
  )
}
