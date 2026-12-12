/** Mirror of SharedSpace on the backend side - see its javadoc for the list of what
 * is DELIBERATELY absent from the public view (identifiers, prices, estimated
 * value, acquisition dates, notes, tags, relations, analyses). */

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
export interface SharedSpaceDto {
  favorites: SharedFavoriteDto[]
  collection: SharedUniverseDto[]
  wishlist: SharedWishlistItemDto[]
  /** When the photo last changed, in milliseconds; null without photo. */
  avatarVersion: number | null
}
