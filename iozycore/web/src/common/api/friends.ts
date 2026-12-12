import { del, get, put } from './client'
import type { MyFriendsDto } from '@/common/types/share'

/** The friends of the signed-in account, the requests it received and the ones it sent. */
export function getFriends(): Promise<MyFriendsDto> {
  return get<MyFriendsDto>('/friends')
}

/** Ask an account, or accept when it already asked. */
export function addFriend(pseudo: string): Promise<void> {
  return put<void>(`/friends/${encodeURIComponent(pseudo)}`)
}

/** Withdraw a request, refuse one, or remove a friend. */
export function removeFriend(pseudo: string): Promise<void> {
  return del<void>(`/friends/${encodeURIComponent(pseudo)}`)
}
