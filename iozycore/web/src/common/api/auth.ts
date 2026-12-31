import { get, patch, post, put } from './client'

/**
 * Sign in, sign out, know who you are.
 *
 * <p>No token is handled here: the session lives in a cookie that the
 * browser sends by itself and that JavaScript cannot read (see
 * SecurityConfig on the server side). So this module only asks questions
 * to the server - it is the one that knows.
 */

/** The state of an instance, to know what to offer before even knowing anyone. */
export interface EtatAuth {
  /** Nobody has an account yet: this is the very first start. */
  aucunCompte: boolean
  /** One more account can be created: the first one, with an invitation code, or freely. */
  creationOuverte: boolean
  /** Anyone can sign up, without an invitation. */
  openSignup: boolean
}

export interface Compte {
  /** Null in a visit: a visitor is nobody, there is no account to name. */
  id: string | null
  /** Null in a visit: a visitor has no address. */
  email: string | null
  /** Unique on the instance, and the only name under which one appears - never the address. */
  pseudo: string
  /**
   * Can administer the INSTANCE - see who has an account, delete one.
   * No access to anyone's data: isolation by owner is
   * complete (see `api/admin`).
   */
  admin: boolean
  /**
   * A VISIT, not an account. The session then names no owner:
   * it sees the catalog - the works, which belong to nobody - and
   * nothing of anyone's ownerships, ratings or wishes. Every write
   * is refused (403).
   */
  invite: boolean
  /**
   * What the account chose for both apps (lot 218). Given by `GET` and
   * `PATCH /auth/me` only: absent from the sign-in answers and for a visit
   * ("not said here"). A null field inside means "never chosen on the
   * account": the device keeps its own setting.
   */
  preferences?: PreferencesCompte | null
  /** When the photo last changed, in milliseconds; null without photo. Given by `GET /auth/me` only. */
  avatarVersion?: number | null
}

/** The accent: the colors of the cover on screen, or the brand terracotta. */
export type AccentCompte = 'AUTO' | 'TERRACOTTA'
export type ApparenceCompte = 'SYSTEM' | 'DARK' | 'LIGHT'
export type LangueTitreCompte = 'FRENCH' | 'ENGLISH' | 'ROMAJI'

export interface PreferencesCompte {
  accent: AccentCompte | null
  appearance: ApparenceCompte | null
  /** The three title languages, in order, each on or off. */
  titleComposition: { language: LangueTitreCompte; enabled: boolean }[] | null
  /** The IozyTest sound effects: on or off, and the volume from 0 to 100. */
  blindtestSound: { enabled: boolean; volume: number } | null
  /** Less motion, or what the system says. */
  motion: 'SYSTEM' | 'REDUCED' | null
  /** The codes of the categories this person collects. Null: never asked; empty: they chose none. */
  collections: string[] | null
  /** True while the covers of the arrival are being sorted: the home page opens them again. */
  sorting: boolean | null
}

/** A change of the profile: only the fields named change. */
/** The pseudo is not here: it is chosen at sign-up and never changes (2026-12-11). */
export interface ModificationCompte {
  preferences?: Partial<PreferencesCompte>
}

export function lireEtatAuth(): Promise<EtatAuth> {
  return get<EtatAuth>('/auth/etat')
}

/** The signed-in account. Rejects with 401 when there is none - this is not a failure. */
export function lireCompte(): Promise<Compte> {
  return get<Compte>('/auth/me')
}

export function seConnecter(email: string, motDePasse: string): Promise<Compte> {
  return post<Compte>('/auth/login', { email, motDePasse })
}

/** The account, signed in; or null when a link was sent to confirm the address. */
export async function creerCompte(params: {
  email: string
  motDePasse: string
  pseudo: string
  codeInvitation?: string
}): Promise<Compte | null> {
  const answer = await post<Compte | { confirmationSent: true }>('/auth/register', params)
  return 'confirmationSent' in answer ? null : answer
}

/** Who made a friend link; `canCreateAccount`: the link is enough for someone who has no account. */
export interface FriendInvitation {
  pseudo: string
  avatarVersion: number | null
  canCreateAccount: boolean
}

export async function readFriendInvitation(token: string): Promise<FriendInvitation> {
  // Often the very first call of a browser: this one brings the anti-CSRF token a POST needs.
  await lireEtatAuth()
  return post<FriendInvitation>('/auth/friend-invitation', { token })
}

/** Opens the account of a confirmation link, and signs in. */
export function confirmEmail(token: string): Promise<Compte> {
  return post<Compte>('/auth/confirm-email', { token })
}

/** Changes the password of the signed-in account; its other sessions close. 400 when the current one is wrong. */
export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return put<void>('/auth/password', { currentPassword, newPassword })
}

/** Changes the address that signs in; every session goes on. 400 when the password is wrong or the address taken. */
export function changeEmail(currentPassword: string, email: string): Promise<void> {
  return put<void>('/auth/email', { currentPassword, email })
}

/** Deletes one's own account and all its data, for good. 409 for the only administrator. */
export function deleteAccount(currentPassword: string): Promise<void> {
  return post<void>('/auth/delete-account', { currentPassword })
}

/** Uses the link of an administrator (see api/admin), and signs in. */
export function resetPassword({ token, password }: { token: string; password: string }): Promise<Compte> {
  return post<Compte>('/auth/reset-password', { token, newPassword: password })
}

export function seDeconnecter(): Promise<void> {
  return post<void>('/auth/logout')
}

/**
 * Browse the catalog without an account. Always possible: there is no
 * setting to check, and nothing to authorize.
 */
export function entrerEnVisite(): Promise<Compte> {
  return post<Compte>('/auth/visite')
}

/** Changes the preferences of the signed-in account (lot 218); a bad value is refused with its reason (400). */
export function modifierCompte(modification: ModificationCompte): Promise<Compte> {
  return patch<Compte>('/auth/me', modification)
}
