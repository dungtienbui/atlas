import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn<typeof fetch>()

/** Loads a fresh copy of the module so it reads the stubbed base URL. */
async function loadApi(baseUrl = 'http://api.test/api/v1/') {
  vi.stubEnv('VITE_API_BASE_URL', baseUrl)
  vi.resetModules()
  return import('./api')
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('apiGet', () => {
  it('sends a GET with a JSON Accept header to the base URL without a double slash', async () => {
    const { apiGet } = await loadApi()
    fetchMock.mockResolvedValue(jsonResponse(200, { data: [] }))

    await expect(apiGet('/places')).resolves.toEqual({ data: [] })

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/places')
    expect(init?.method).toBe('GET')
    expect(init?.headers).toMatchObject({ Accept: 'application/json' })
  })

  it('throws ApiError with the Laravel error body on a non-2xx response', async () => {
    const { apiGet, ApiError } = await loadApi()
    fetchMock.mockResolvedValue(
      jsonResponse(422, { message: 'Invalid.', errors: { q: ['Required.'] } }),
    )

    const error = await apiGet('/search').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      message: 'Invalid.',
      body: { message: 'Invalid.', errors: { q: ['Required.'] } },
    })
  })

  it('uses a generic message when the error body is not JSON', async () => {
    const { apiGet } = await loadApi()
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }))

    await expect(apiGet('/health')).rejects.toMatchObject({
      status: 502,
      body: null,
      message: 'Request failed with status 502',
    })
  })
})

describe('getHealth', () => {
  it('calls GET /health and passes the abort signal through', async () => {
    const { getHealth } = await loadApi()
    const body = { data: { status: 'ok', database: 'ok' } }
    fetchMock.mockResolvedValue(jsonResponse(200, body))
    const controller = new AbortController()

    await expect(getHealth(controller.signal)).resolves.toEqual(body)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/health')
    expect(init?.signal).toBe(controller.signal)
  })
})

describe('listPlaces', () => {
  it('calls GET /places with only the given filters', async () => {
    const { listPlaces } = await loadApi()
    const body = {
      data: [],
      meta: { current_page: 2, per_page: 12, last_page: 2, total: 13 },
      links: {},
    }
    fetchMock.mockResolvedValue(jsonResponse(200, body))

    await expect(listPlaces({ region: 'ho-chi-minh', page: 2, perPage: 12 })).resolves.toEqual(body)

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/places?region=ho-chi-minh&page=2&per_page=12')
  })
})

describe('buildPlacesQuery', () => {
  it('returns an empty string when no filter is set', async () => {
    const { buildPlacesQuery } = await loadApi()
    expect(buildPlacesQuery({})).toBe('')
  })

  it('encodes bbox and category', async () => {
    const { buildPlacesQuery } = await loadApi()
    expect(buildPlacesQuery({ category: 'history', bbox: '10.7,106.6,10.8,106.7' })).toBe(
      '?category=history&bbox=10.7%2C106.6%2C10.8%2C106.7',
    )
  })
})

describe('listCategories', () => {
  it('calls GET /categories with the applies_to filter', async () => {
    const { listCategories } = await loadApi()
    const body = { data: [{ slug: 'cho', name: 'Chợ', applies_to: 'place' }] }
    fetchMock.mockResolvedValue(jsonResponse(200, body))

    await expect(listCategories({ appliesTo: 'place' })).resolves.toEqual(body)

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/categories?applies_to=place')
  })

  it('calls GET /categories without a query when no filter is given', async () => {
    const { listCategories } = await loadApi()
    fetchMock.mockResolvedValue(jsonResponse(200, { data: [] }))

    await listCategories()

    const [url] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/api/v1/categories')
  })
})
