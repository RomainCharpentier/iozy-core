import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFriend, getFriends, removeFriend } from '@/common/api/friends'
import { queryKeys } from '@/common/lib/queryKeys'

/** The friends of the account and the two gestures on a link; each refreshes the lists and the pages. */
export function useAmis(actif = true) {
  const queryClient = useQueryClient()
  const amis = useQuery({ queryKey: queryKeys.friends, queryFn: getFriends, enabled: actif })
  const apres = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.friends }),
      queryClient.invalidateQueries({ queryKey: queryKeys.mySpace }),
      queryClient.invalidateQueries({ queryKey: ['share', 'profile'] }),
    ])
  // The screens show the error of either gesture: a new one clears what the other left.
  const ajouter = useMutation({
    mutationFn: (pseudo: string) => addFriend(pseudo),
    onMutate: () => {
      retirer.reset()
    },
    onSuccess: apres,
  })
  const retirer = useMutation({
    mutationFn: (pseudo: string) => removeFriend(pseudo),
    onMutate: () => {
      ajouter.reset()
    },
    onSuccess: apres,
  })
  return { amis, ajouter, retirer }
}
