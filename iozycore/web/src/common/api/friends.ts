import { del, get, post, put } from './client'
import type { ActivityTileDto, FriendCommentDto, FriendDto, MyFriendsDto } from '@/common/types/share'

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

/** The open pages whose pseudo contains the text, the closest first. */
export function searchMembers(text: string, signal?: AbortSignal): Promise<FriendDto[]> {
  return get<FriendDto[]>(`/friends/search?q=${encodeURIComponent(text)}`, signal)
}

/** Ask an account, or accept when it already asked. */
export function addFriend(pseudo: string): Promise<void> {
  return put<void>(`/friends/${encodeURIComponent(pseudo)}`)
}

/** A link that makes whoever uses it a friend: once, for a week. */
export function createFriendInvitation(): Promise<{ token: string; expiresAt: string }> {
  return post('/friends/invitations')
}

export function acceptFriendInvitation(token: string): Promise<void> {
  return post<void>('/friends/invitations/accept', { token })
}

/** Withdraw a request, refuse one, or remove a friend. */
export function removeFriend(pseudo: string): Promise<void> {
  return del<void>(`/friends/${encodeURIComponent(pseudo)}`)
}
