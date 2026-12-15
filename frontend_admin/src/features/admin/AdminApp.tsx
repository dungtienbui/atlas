import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { AppLink } from '../../app/AppLink'
import { homePath } from '../../app/publicLinks'
import { adminApi, fieldErrors, isUnauthenticated } from '../../lib/adminApi'
import { resetAdminSession } from './adminQueries'
import { adminPaths, type AdminRoute } from './adminRoutes'
import { ArticleEditor } from './ArticleEditor'
import { ArticlesPage } from './ArticlesPage'
import { adminKeys } from './lookups'
import { MediaPage } from './MediaPage'
import { PlaceEditor } from './PlaceEditor'
import { PlacesPage } from './PlacesPage'
import { SourcesPage } from './SourcesPage'
import { BUTTON } from './styles'
import { ErrorBanner, Field, INPUT } from './ui'

/**
 * CMS shell (Work Item 00006): Sanctum session check, login, navigation and
 * the admin pages. Every admin request is authorised by the backend; this
 * check only decides whether to show the login form.
 */
export function AdminApp({ route }: { route: AdminRoute }) {
  const me = useQuery({
    queryKey: adminKeys.me,
    queryFn: ({ signal }) => adminApi.me(signal),
    retry: (count, error) => !isUnauthenticated(error) && count < 2,
  })

  if (me.isPending) {
    return <p className="p-6 text-sm text-slate-600">Đang kiểm tra phiên đăng nhập…</p>
  }
  if (isUnauthenticated(me.error)) return <LoginForm />
  // A failed background check (e.g. network down) keeps the page, so unsaved edits are not lost.
  if (!me.data) return <div className="p-6"><ErrorBanner error={me.error} /></div>

  return (
    <AdminLayout userName={me.data.data.name} route={route}>
      <AdminPage route={route} />
    </AdminLayout>
  )
}

function AdminPage({ route }: { route: AdminRoute }) {
  switch (route.kind) {
    case 'places':
      return <PlacesPage />
    case 'place':
      return <PlaceEditor key={route.id ?? 'new'} id={route.id} />
    case 'articles':
      return <ArticlesPage placeId={route.placeId} />
    case 'article':
      return <ArticleEditor key={route.id ?? 'new'} id={route.id} initialPlaceId={route.placeId} />
    case 'sources':
      return <SourcesPage />
    case 'media':
      return <MediaPage />
    default:
      return <p className="text-sm text-slate-700">Không tìm thấy trang quản trị này.</p>
  }
}

const NAV: { label: string; href: string; kinds: AdminRoute['kind'][] }[] = [
  { label: 'Địa điểm', href: adminPaths.places(), kinds: ['places', 'place'] },
  { label: 'Bài viết', href: adminPaths.articles(), kinds: ['articles', 'article'] },
  { label: 'Nguồn', href: adminPaths.sources(), kinds: ['sources'] },
  { label: 'Ảnh', href: adminPaths.media(), kinds: ['media'] },
]

function AdminLayout({ userName, route, children }: { userName: string; route: AdminRoute; children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const logout = useMutation({
    mutationFn: adminApi.logout,
    onSettled: () => {
      void resetAdminSession(queryClient)
    },
  })

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200 bg-white px-4 py-3">
        <AppLink href={adminPaths.places()} className="text-lg font-bold text-emerald-900">
          Atlas CMS
        </AppLink>
        <nav aria-label="Quản trị" className="flex flex-wrap gap-1">
          {NAV.map((item) => {
            const active = item.kinds.includes(route.kind)
            return (
              <AppLink
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? 'bg-emerald-100 text-emerald-900' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                {item.label}
              </AppLink>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-slate-700">
          <a href={homePath()} className="underline-offset-2 hover:underline">
            Xem trang công khai
          </a>
          <span>{userName}</span>
          <button type="button" className={BUTTON.secondary} onClick={() => logout.mutate()} disabled={logout.isPending}>
            Đăng xuất
          </button>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">{children}</main>
    </div>
  )
}

function LoginForm() {
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation({
    mutationFn: () => adminApi.login(email, password),
    onSuccess: (result) => queryClient.setQueryData(adminKeys.me, result),
  })
  const errors = fieldErrors(login.error)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    login.mutate()
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-white p-6 shadow">
        <h1 className="text-xl font-bold text-slate-900">Đăng nhập Atlas CMS</h1>
        <Field label="Email" htmlFor="login-email" errors={errors.email}>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            required
            className={INPUT}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Mật khẩu" htmlFor="login-password" errors={errors.password}>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            className={INPUT}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {login.isError && Object.keys(errors).length === 0 && <ErrorBanner error={login.error} />}
        <button type="submit" className={BUTTON.primary} disabled={login.isPending}>
          {login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  )
}
