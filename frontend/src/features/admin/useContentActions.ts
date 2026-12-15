import { useMutation, useQueryClient } from '@tanstack/react-query'

/**
 * Mutation that refreshes every admin query when it succeeds, so lists,
 * lookups and the open form show the new state.
 */
export function useAdminMutation<TArgs, TResult>(
  mutationFn: (args: TArgs) => Promise<TResult>,
  onSuccess?: (result: TResult) => void,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin'], refetchType: 'active' })
      onSuccess?.(result)
    },
  })
}
