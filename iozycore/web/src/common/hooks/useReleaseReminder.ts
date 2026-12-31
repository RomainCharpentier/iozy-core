import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/common/lib/queryKeys'
import { readReminder, setReminder } from '@/common/lib/releaseReminder'

/** `on` is undefined until known, and null when this browser cannot be told anything. */
export function useReleaseReminder() {
  const queryClient = useQueryClient()
  const reminder = useQuery({ queryKey: queryKeys.releaseReminder, queryFn: readReminder })
  const change = useMutation({ mutationFn: setReminder, onSuccess: (state) => queryClient.setQueryData(queryKeys.releaseReminder, state) })
  return {
    on: reminder.data === null ? null : reminder.data?.on,
    change: change.mutate,
    pending: change.isPending,
    error: change.error,
  }
}
