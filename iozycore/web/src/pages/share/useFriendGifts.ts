import { useQuery } from '@tanstack/react-query'
import { listFriendGifts } from '@/common/api/friends'
import { useAmis } from '@/common/hooks/useAmis'
import { queryKeys } from '@/common/lib/queryKeys'

/** The wishes of this account and who gives them; undefined for anyone who is not its friend, the account itself included. */
export function useFriendGifts(pseudo: string, signedIn: boolean) {
  const { amis } = useAmis(signedIn)
  const friend = signedIn && !!amis.data?.friends.some((f) => f.pseudo.toLowerCase() === pseudo.toLowerCase())
  const gifts = useQuery({ queryKey: queryKeys.friendGifts(pseudo), queryFn: () => listFriendGifts(pseudo), enabled: friend })
  return friend ? gifts.data : undefined
}
