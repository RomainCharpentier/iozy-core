import { sansCoinCorne } from './coverAddress'

/**
 * The covers of the shop list, kept on the device next to the pocket copy: in a
 * shop without network, the cover is what one recognizes on the shelf.
 *
 * They are read through the server, the only address that lets a page keep the
 * bytes of a cover from another host. The Cache API needs https: over plain
 * http nothing is kept, and the screen shows the title.
 */
const CACHE = 'iozycore-covers'

function addressOf(url: string): string {
  return new URL(`/api/covers/image?url=${encodeURIComponent(sansCoinCorne(url))}`, location.origin).href
}

/** Keeps exactly these covers: the new ones are read, the others are dropped. */
export async function keepCovers(urls: string[]): Promise<void> {
  if (!('caches' in window)) return
  try {
    const cache = await caches.open(CACHE)
    const wanted = new Set(urls.map(addressOf))
    for (const request of await cache.keys()) {
      if (!wanted.has(request.url)) await cache.delete(request)
    }
    // One at a time: the BnF blocks an address that asks for many at once.
    for (const address of wanted) {
      if (await cache.match(address, { ignoreVary: true })) continue
      const response = await fetch(address).catch(() => null)
      if (response?.ok) await cache.put(address, response)
    }
  } catch {
    // A full storage or private browsing: the list works, without its covers.
  }
}

export async function readKeptCover(url: string): Promise<Blob | null> {
  if (!('caches' in window)) return null
  try {
    const cache = await caches.open(CACHE)
    return (await (await cache.match(addressOf(url), { ignoreVary: true }))?.blob()) ?? null
  } catch {
    return null
  }
}

export async function forgetCovers(): Promise<void> {
  if ('caches' in window) await caches.delete(CACHE).catch(() => false)
}
