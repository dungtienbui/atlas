import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<typeof fetch>()

async function loadAdminApi() {
  vi.stubEnv('VITE_API_BASE_URL', 'http://api.test/api/v1')
  vi.resetModules()
  return import('./adminApi')
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('document', { cookie: 'other=1; XSRF-TOKEN=abc%3D%3D' })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('adminApi', () => {
  it('derives the backend origin and reads cookies', async () => {
    const { backendOrigin, readCookie } = await loadAdminApi()
    expect(backendOrigin('http://localhost:8000/api/v1')).toBe('http://localhost:8000')
    expect(readCookie('XSRF-TOKEN', 'a=1; XSRF-TOKEN=x%3D')).toBe('x=')
    expect(readCookie('missing', 'a=1')).toBeNull()
  })

  it('sends credentials and the XSRF header on writes', async () => {
    const { adminApi } = await loadAdminApi()
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { id: 1 } }), { status: 201 }))

    await adminApi.createSource({ title: 'T', source_type: 'book' })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/admin/sources')
    expect(init?.credentials).toBe('include')
    expect((init?.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('abc==')
  })

  it('refreshes the CSRF cookie and retries once on 419', async () => {
    const { adminApi } = await loadAdminApi()
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 419 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    await adminApi.deleteSource(3)

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'http://api.test/api/v1/admin/sources/3',
      'http://api.test/sanctum/csrf-cookie',
      'http://api.test/api/v1/admin/sources/3',
    ])
  })

  it('throws ApiError with field errors on 422', async () => {
    const { adminApi, fieldErrors } = await loadAdminApi()
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: 'Invalid', errors: { slug: ['Taken'] } }), { status: 422 }),
    )
    const error = await adminApi.createSource({ title: '', source_type: 'book' }).catch((e: unknown) => e)
    expect(fieldErrors(error)).toEqual({ slug: ['Taken'] })
  })
})
