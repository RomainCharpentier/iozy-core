import { get, put } from './client'
import type { SharedSpaceDto } from '@/common/types/share'

/**
 * The public page of an account, at /u/pseudo (owner, 2026-12-10): open unless
 * its owner closed it. The "Partager" screen and its secret links left on
 * 2026-12-11: this page is the only way to show one's collection.
 */
export function getPublicProfile(pseudo: string): Promise<SharedSpaceDto> {
  return get<SharedSpaceDto>(`/public/profiles/${encodeURIComponent(pseudo)}`)
}

export function getProfileVisibility(): Promise<{ open: boolean }> {
  return get<{ open: boolean }>('/share/profile')
}

export function setProfileVisibility(open: boolean): Promise<{ open: boolean }> {
  return put<{ open: boolean }>('/share/profile', { open })
}
