import { QueryClient, QueryObserver, type QueryKey, type QueryObserverResult } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { refreshAdminQueries, resetAdminSession } from './adminQueries'
import { adminKeys } from './lookups'

const clients: QueryClient[] = []

function createClient(): QueryClient {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  clients.push(client)
  return client
}

/** Subscribes to a query like a mounted component and tracks its latest result. */
async function mount(client: QueryClient, queryKey: QueryKey, queryFn: () => Promise<unknown>) {
  const seen: { result?: QueryObserverResult } = {}
  new QueryObserver(client, { queryKey, queryFn }).subscribe((result) => {
    seen.result = result
  })
  await vi.waitFor(() => expect(seen.result?.status).toBe('success'))
  return seen
}

afterEach(() => {
  clients.splice(0).forEach((client) => client.clear())
})

describe('resetAdminSession', () => {
  it('shows the logged-out state to the mounted session query and drops other admin data', async () => {
    const client = createClient()
    let loggedIn = true
    const me = await mount(client, adminKeys.me, async () => {
      if (!loggedIn) throw new Error('Unauthenticated.')
      return 'admin'
    })
    client.setQueryData(adminKeys.allPlaces, ['place'])

    loggedIn = false
    await resetAdminSession(client)

    expect(me.result?.status).toBe('error')
    expect(me.result?.data).toBeUndefined()
    expect(client.getQueryData(adminKeys.allPlaces)).toBeUndefined()
  })
})

describe('refreshAdminQueries', () => {
  it('refetches mounted admin queries but not the deleted item', async () => {
    const client = createClient()
    const deletedKey = ['admin', 'places', 'one', 1]
    const loadDeleted = vi.fn(async () => 'place 1')
    const loadList = vi.fn(async () => 'list')
    const deleted = await mount(client, deletedKey, loadDeleted)
    await mount(client, ['admin', 'places', 'list'], loadList)

    await refreshAdminQueries(client, deletedKey)

    expect(loadDeleted).toHaveBeenCalledTimes(1)
    expect(deleted.result?.status).toBe('success')
    expect(loadList).toHaveBeenCalledTimes(2)
  })
})
