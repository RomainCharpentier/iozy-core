import { buildQuery, del, get, put, request } from './client'
import type { SharedSpaceDto } from '@/common/types/share'

/**
 * The public page of an account, at /u/pseudo (owner, 2026-12-10): open unless
 * its owner closed it. The "Partager" screen and its secret links left on
 * 2026-12-11: this page is the only way to show one's collection.
 */
export function getPublicProfile(pseudo: string): Promise<SharedSpaceDto> {
  return get<SharedSpaceDto>(`/public/profiles/${encodeURIComponent(pseudo)}`)
}

/** The page of the signed-in account, even while it is closed: what visitors see, plus every friend. */
export function getMySpace(): Promise<SharedSpaceDto> {
  return get<SharedSpaceDto>('/share/profile/space')
}

/** The works put first on the page, oldest first. */
export function listFavorites(): Promise<string[]> {
  return get<string[]>('/share/profile/favorites')
}

/** Last, or just before another favorite. */
export function addFavorite(entityId: string, before?: string): Promise<void> {
  return put<void>(`/share/profile/favorites/${entityId}${buildQuery({ before })}`)
}

export function removeFavorite(entityId: string): Promise<void> {
  return del<void>(`/share/profile/favorites/${entityId}`)
}

/** The server crops the photo to a square and keeps it as a small JPEG. */
export function setAvatar(image: Blob): Promise<{ avatarVersion: number }> {
  const form = new FormData()
  form.append('image', image, 'photo.jpg')
  return request<{ avatarVersion: number }>('/share/profile/avatar', { method: 'PUT', body: form })
}

export function removeAvatar(): Promise<void> {
  return del<void>('/share/profile/avatar')
}

/** The photo of the signed-in account; the version changes the address when the photo changes. */
export function myAvatarAddress(version: number | null | undefined): string | null {
  return version ? `/api/share/profile/avatar?v=${version}` : null
}

/** The photo shown on an open public page. */
export function publicAvatarAddress(pseudo: string, version: number | null | undefined): string | null {
  return version ? `/api/public/profiles/${encodeURIComponent(pseudo)}/avatar?v=${version}` : null
}

export function getProfileVisibility(): Promise<{ open: boolean }> {
  return get<{ open: boolean }>('/share/profile')
}

export function setProfileVisibility(open: boolean): Promise<{ open: boolean }> {
  return put<{ open: boolean }>('/share/profile', { open })
}

/** Whether friends see what the account adds, rates and finishes: off until it says so. */
export function getActivitySharing(): Promise<{ shared: boolean }> {
  return get<{ shared: boolean }>('/share/profile/activity')
}

export function setActivitySharing(shared: boolean): Promise<{ shared: boolean }> {
  return put<{ shared: boolean }>('/share/profile/activity', { shared })
}

/** Whether any visitor of the public page sees the ratings: off until the account says so. */
export function getRatingsSharing(): Promise<{ shared: boolean }> {
  return get<{ shared: boolean }>('/share/profile/ratings')
}

export function setRatingsSharing(shared: boolean): Promise<{ shared: boolean }> {
  return put<{ shared: boolean }>('/share/profile/ratings', { shared })
}
