import type { Rank } from '@/common/types/tierList'

/** Mirror of SharedSpace on the backend side - see its javadoc for the list of what
 * is DELIBERATELY absent from the public view (identifiers, prices, estimated
 * value, notes, tags, relations, analyses). */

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

/** What a visitor of /u/pseudo receives: the favorites, the collection (owned works only) and the wishes. */
/** A work with one date: since when it is in progress, or when it arrived. */
export interface SharedMomentDto {
  entityId: string
  title: string
  coverImageUrl: string | null
  date: string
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

/** One tile of the wall: the latest thing one account did with one work. Never a price nor a comment. */
export interface ActivityTileDto {
  who: FriendDto
  /** The signed-in account itself. */
  mine: boolean
  entityId: string
  title: string
  coverImageUrl: string | null
  kind: 'ADDED' | 'RATED' | 'FINISHED'
  rating: number | null
  /** Only one its author opened to friends. */
  comment: string | null
  /** "2026-12-16". */
  day: string
}

export interface SharedSpaceDto {
  favorites: SharedFavoriteDto[]
  collection: SharedUniverseDto[]
  wishlist: SharedWishlistItemDto[]
  /** When the photo last changed, in milliseconds; null without photo. */
  avatarVersion: number | null
  /** "2025-07": the month the account was created. */
  memberSince: string | null
  copies: number
  now: SharedMomentDto[]
  recent: SharedMomentDto[]
  tierLists: SharedTierListDto[]
  /** Accepted friends whose page is open. */
  friends: FriendDto[]
}
