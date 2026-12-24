import {
  LISTING_PLATFORM_LABELS,
  type Condition,
  type ListingDto,
  type ListingPlatform,
  type ShippingEstimateKind,
} from '@/common/types/purchaseAnalysis'

export interface QueuedItem {
  seriesTitle: string
  editionName: string
  volumesText: string
  includedVolumes: number[]
}

/** What the form starts with. An absent field starts empty: it is never guessed. */
export interface ListingPrefill {
  platform?: ListingPlatform
  url?: string
  rawTitle?: string
  description?: string
  askingPrice?: string
  shippingFee?: string
  shippingKind?: ShippingEstimateKind
  buyerProtectionFee?: string
  condition?: Condition
  conditionAppliesToContainer?: boolean
  photoUrls?: string[]
  items?: QueuedItem[]
}

/** The title the form sends when the user gave none. */
export function defaultTitle(platform: ListingPlatform): string {
  return `Lot ${LISTING_PLATFORM_LABELS[platform]}`
}

/** The inputs of a saved analysis, to run it again. */
export function prefillFromListing(listing: ListingDto): ListingPrefill {
  return {
    platform: listing.platform,
    url: listing.url ?? '',
    rawTitle: listing.rawTitle === defaultTitle(listing.platform) ? '' : listing.rawTitle,
    description: listing.description ?? '',
    askingPrice: String(listing.askingPrice),
    // The server stores 0 for an amount nobody gave: only the kind tells it from a free shipping.
    shippingFee: listing.shippingKind === 'UNKNOWN' ? '' : String(listing.shippingFee),
    shippingKind: listing.shippingKind,
    buyerProtectionFee: listing.buyerProtectionFee ? String(listing.buyerProtectionFee) : '',
    condition: listing.condition,
    conditionAppliesToContainer: listing.conditionAppliesToContainer,
    photoUrls: listing.photoUrls,
    items: listing.items.map((item) => {
      const volumes = [...item.includedVolumes].sort((a, b) => a - b)
      return {
        seriesTitle: item.series.title,
        editionName: item.editionNameRaw,
        volumesText: volumes.join(', '),
        includedVolumes: volumes,
      }
    }),
  }
}

const WEB_LINK = /https?:\/\/[^\s<>"']+/i

function firstWebLink(text: string): string | undefined {
  const link = text.match(WEB_LINK)?.[0].replace(/[).,;:!?\]»]+$/, '')
  return link && URL.canParse(link) ? link : undefined
}

/**
 * What the phone shares with the app (`share_target` of the manifest). Untrusted text: it only
 * fills fields, and only an http(s) link is kept. Apps often put the link inside `text`.
 */
export function prefillFromShare(params: URLSearchParams): ListingPrefill {
  const read = (name: string) => params.get(name)?.trim() ?? ''
  const withoutLink = (text: string) => text.replace(WEB_LINK, '').trim()
  return {
    url: firstWebLink(read('url')) ?? firstWebLink(read('text')) ?? firstWebLink(read('title')),
    rawTitle: withoutLink(read('title')),
    description: withoutLink(read('text')),
  }
}
