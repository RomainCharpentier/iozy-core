import type { Rank } from './tierList'

/** Mirror of SharedSpace on the backend side - see its javadoc for the list of what
 * is DELIBERATELY absent from the public view (identifiers, prices, estimated
 * value, tags, relations, analyses; ratings unless the owner shows them; comments
 * unless they are open to the friend who reads). */

export interface SharedCollectionItemDto {
  /** The work in the shared catalog: its page, for a signed-in visitor. */
  entityId: string
  title: string
  coverImageUrl: string | null
  /** Editions really owned (often a single one, empty if not filled in). */
  editions: string[]
  /** DISTINCT volumes owned - 0 for a work owned without a precise volume. */
  ownedVolumeCount: number
  /** null = unknown total: the progress is then not displayed, never guessed. */
  totalVolumes: number | null
}

export interface SharedUniverseDto {
  label: string
  /** With `colorKey`, what its color comes from (see lib/entityTypeVisuals). */
  code: string
  colorKey: string | null
  items: SharedCollectionItemDto[]
}

export interface SharedWishlistItemDto {
  entityId: string
  title: string
  coverImageUrl: string | null
  addedAt: string
}

/** A work its owner put first on the page, with its star on the work page. */
export interface SharedFavoriteDto {
  entityId: string
  title: string
  coverImageUrl: string | null
}

/** What the account did with a work, one day. */
export interface SharedNewsDto {
  entityId: string
  title: string
  coverImageUrl: string | null
  kind: 'ADDED' | 'STARTED' | 'PLAYED' | 'FINISHED' | 'DROPPED' | 'RATED' | 'COMMENTED'
  /** null: none, or not for the one who reads. */
  rating: number | null
  comment: string | null
  /** "2026-12-16". */
  day: string
}

export interface SharedTierListDto {
  name: string
  rows: { rank: Rank; works: SharedFavoriteDto[] }[]
}

/** Another account as one sees it: its pseudo and its photo (null: none). */
export interface FriendDto {
  pseudo: string
  avatarVersion: number | null
}

export interface MyFriendsDto {
  friends: FriendDto[]
  received: FriendDto[]
  sent: FriendDto[]
}

/** A comment a friend opened on a work. */
export interface FriendCommentDto {
  who: FriendDto
  /** The volume it is about; null: the whole work. */
  variantId: string | null
  rating: number | null
  comment: string
}

/** The latest thing a friend did with one work. Never a price. */
export interface ActivityTileDto {
  who: FriendDto
  entityId: string
  entityTypeId: string
  title: string
  coverImageUrl: string | null
  kind: 'ADDED' | 'RATED' | 'FINISHED'
  rating: number | null
  /** Only one its author opened to friends. */
  comment: string | null
  /** "2026-12-16". */
  day: string
}

/** What a reader of /u/pseudo receives, and the owner on Profil: the server already kept what is private. */
export interface SharedSpaceDto {
  favorites: SharedFavoriteDto[]
  collection: SharedUniverseDto[]
  wishlist: SharedWishlistItemDto[]
  /** When the photo last changed, in milliseconds; null without photo. */
  avatarVersion: number | null
  /** "2025-07": the month the account was created. */
  memberSince: string | null
  copies: number
  /** The latest first. */
  activity: SharedNewsDto[]
  /** The owned works, the last arrived first; one without a date is left out. */
  newestFirst: string[]
  /** By work id; empty when the owner keeps them. */
  ratings: Record<string, number>
  tierLists: SharedTierListDto[]
  /** Accepted friends whose page is open. */
  friends: FriendDto[]
}
