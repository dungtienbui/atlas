import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { refreshAdminQueries } from './adminQueries'

/**
 * Mutation that refreshes every admin query when it succeeds, so lists,
 * lookups and the open form show the new state. Deletes from an open form pass
 * the form's query as `deletedKey`.
 */
export function useAdminMutation<TArgs, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>,
  onSuccess?: (result: TResult) => void,
  deletedKey?: QueryKey,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      await refreshAdminQueries(queryClient, deletedKey)
      onSuccess?.(result)
    },
  })
}
