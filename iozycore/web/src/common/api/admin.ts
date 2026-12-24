import type { ReleaseRefreshOutcome } from '@/common/types/api'
import { del, get, post, put } from './client'

/**
 * Administration of the INSTANCE: who has an account, who administers, and deleting one.
 *
 * <p>Reserved for administrator accounts (`compte.admin`, see `api/auth`) -
 * but it is the <b>server</b> that enforces it: every `/api/admin/**` answers 403
 * without the role. What the screen does with `compte.admin` is avoid offering
 * a closed door, never protect anything.
 *
 * <p>Nothing here gives access to anyone's data: only
 * metadata, and numbers.
 */

/** What an account weighs - what would be destroyed by deleting it. */
export interface VolumeDuCompte {
  possessions: number
  envies: number
  experiences: number
  classements: number
  analyses: number
  total: number
}

export interface CompteAdministre {
  id: string
  pseudo: string
  email: string
  admin: boolean
  /** ISO 8601, as the server writes it. */
  creeLe: string
  volume: VolumeDuCompte
}

export function listerComptes(): Promise<CompteAdministre[]> {
  return get<CompteAdministre[]>('/admin/comptes')
}

/**
 * Deletes an account and **all** its data. Final, no recovery.
 *
 * <p>409 when the administrator targets their own account: the server refuses it,
 * and this guarantees that someone always remains to administer.
 */
export function supprimerCompte(id: string): Promise<void> {
  return del<void>(`/admin/comptes/${id}`)
}

/** For a forgotten password: the secret of a link that works once, for an hour. 409 on one's own account. */
export function createResetLink(id: string): Promise<{ token: string; expiresAt: string }> {
  return post(`/admin/comptes/${id}/reset-link`)
}

/** The secret of a link that creates one account, once, for a week. */
export function createInvitation(): Promise<{ token: string; expiresAt: string }> {
  return post('/admin/comptes/invitations')
}

/** Names an administrator, or takes the role back. 409 on one's own account. */
export function setAdministrator(id: string, admin: boolean): Promise<void> {
  const path = `/admin/comptes/${id}/admin`
  return admin ? put<void>(path) : del<void>(path)
}

/**
 * The nightly backup (lot 249), as the server reads it in the backup folder:
 * dates, a size, a count - never the content of a backup.
 */
export interface BackupStatus {
  /** False when no backup folder is set on this installation. */
  configured: boolean
  /** False when the folder is set but cannot be read. */
  readable: boolean
  /** ISO 8601: when the last good backup was made; null when none has succeeded yet. */
  lastSuccess: string | null
  /** What the newest backup weighs, in bytes; null without any. */
  lastSizeBytes: number | null
  /** How many backups the folder keeps. */
  kept: number
  /** ISO 8601: when the oldest kept backup was written; null without any. */
  oldest: string | null
}

export function readBackupStatus(): Promise<BackupStatus> {
  return get<BackupStatus>('/admin/backup')
}

export type SourceProblem = 'KEY_MISSING' | 'QUOTA_REACHED'

/** What the server knows about its own state (F-05). A line it could not read is null. */
export interface InstanceHealth {
  version: string
  /** The last pass, whoever started it; `finishedAt` and `outcome` are null when there never was one. */
  releases: { scheduled: boolean; finishedAt: string | null; outcome: ReleaseRefreshOutcome | null } | null
  accounts: number | null
  /** `bytes` is null when no folder can keep the covers. */
  covers: { bytes: number | null } | null
  /** `problem` is null when nothing wrong is known: no source is called to know it. */
  sources: { name: string; problem: SourceProblem | null }[] | null
}

export function readInstanceHealth(): Promise<InstanceHealth> {
  return get<InstanceHealth>('/admin/health')
}
