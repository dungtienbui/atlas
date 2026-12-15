import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { adminKeys } from './lookups'

/**
 * Refetches the admin queries on screen after a change. `deletedKey` is the
 * detail query of an item that was just deleted: refetching it would only
 * retry a 404 and put the form in an error state before leaving the page.
 */
export function refreshAdminQueries(queryClient: QueryClient, deletedKey?: QueryKey): Promise<void> {
  const deleted = deletedKey && JSON.stringify(deletedKey)
  return queryClient.invalidateQueries({
    queryKey: ['admin'],
    refetchType: 'active',
    predicate: (query) => JSON.stringify(query.queryKey) !== deleted,
  })
}

/**
 * Drops the cached admin data and checks the session again. The session query
 * is reset, not removed: removing a query that is on screen leaves its last
 * result there, so the CMS would stay visible after logging out.
 */
export function resetAdminSession(queryClient: QueryClient): Promise<void> {
  queryClient.removeQueries({ queryKey: ['admin'], predicate: (query) => query.queryKey[1] !== adminKeys.me[1] })
  return queryClient.resetQueries({ queryKey: adminKeys.me })
}
