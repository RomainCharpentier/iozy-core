import { del, get, put } from './client'
import type { ActivityTileDto, FriendCommentDto, FriendDto, GiftDto, MyFriendsDto } from '@/common/types/share'

/** The friends of the signed-in account, the requests it received and the ones it sent. */
export function getFriends(): Promise<MyFriendsDto> {
  return get<MyFriendsDto>('/friends')
}

/** What the friends who share it added, rated or finished, the newest first: a few, or all of it. */
export function getFriendsActivity(all = false): Promise<ActivityTileDto[]> {
  return get<ActivityTileDto[]>(all ? '/friends/activity?all=true' : '/friends/activity')
}

/** The comments friends opened on a work, the newest first. */
export function listFriendsComments(entityId: string): Promise<FriendCommentDto[]> {
  return get<FriendCommentDto[]>(`/friends/comments?entityId=${entityId}`)
}

/** The wishes of a friend, each with the one who gives it. */
export function listFriendGifts(pseudo: string): Promise<GiftDto[]> {
  return get<GiftDto[]>(`/friends/${encodeURIComponent(pseudo)}/gifts`)
}

/** Give this wish, or stop giving it. */
export function setGift(pseudo: string, wishId: string, given: boolean): Promise<void> {
  const path = `/friends/${encodeURIComponent(pseudo)}/gifts/${wishId}`
  return given ? put<void>(path) : del<void>(path)
}

/** The open pages whose pseudo contains the text, the closest first. */
export function searchMembers(text: string, signal?: AbortSignal): Promise<FriendDto[]> {
  return get<FriendDto[]>(`/friends/search?q=${encodeURIComponent(text)}`, signal)
}

/** Ask an account, or accept when it already asked. */
export function addFriend(pseudo: string): Promise<void> {
  return put<void>(`/friends/${encodeURIComponent(pseudo)}`)
}

/** Withdraw a request, refuse one, or remove a friend. */
export function removeFriend(pseudo: string): Promise<void> {
  return del<void>(`/friends/${encodeURIComponent(pseudo)}`)
}
