import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetCovers, keepCovers, readKeptCover } from './keptCovers'

/** The part of the browser's Cache API used here: jsdom has none. */
function fakeCaches() {
  const stores = new Map<string, Map<string, Response>>()
  const absolute = (address: string) => new URL(address, location.origin).href
  return {
    stores,
    delete: async (name: string) => stores.delete(name),
    open: async (name: string) => {
      const store = stores.get(name) ?? new Map<string, Response>()
      stores.set(name, store)
      return {
        keys: async () => [...store.keys()].map((url) => ({ url })),
        match: async (address: string) => store.get(absolute(address))?.clone(),
        put: async (address: string, response: Response) => void store.set(absolute(address), response),
        delete: async (request: { url: string }) => store.delete(request.url),
      }
    },
  }
}

const ONE = 'https://s4.anilist.co/one.jpg'
const TWO = 'https://s4.anilist.co/two.jpg'

describe('the covers kept for a check without network', () => {
  const network = vi.fn(async (_address: string) => new Response('image'))

  beforeEach(() => {
    network.mockClear()
    vi.stubGlobal('caches', fakeCaches())
    vi.stubGlobal('fetch', network)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('reads each cover once, and drops the ones no longer looked for', async () => {
    await keepCovers([ONE, ONE, TWO])
    await keepCovers([TWO])
    expect(network).toHaveBeenCalledTimes(2)
    expect(await readKeptCover(TWO)).not.toBeNull()
    expect(await readKeptCover(ONE)).toBeNull()
  })

  it('goes on after a cover that fails, and asks for it again the next time', async () => {
    network.mockRejectedValueOnce(new Error('no network'))
    await keepCovers([ONE, TWO])
    expect(await readKeptCover(ONE)).toBeNull()
    expect(await readKeptCover(TWO)).not.toBeNull()
    await keepCovers([ONE, TWO])
    expect(await readKeptCover(ONE)).not.toBeNull()
  })

  it('forgets everything when the account leaves', async () => {
    await keepCovers([ONE])
    await forgetCovers()
    expect(await readKeptCover(ONE)).toBeNull()
  })

  it('does nothing in a browser without the cache (plain http)', async () => {
    vi.unstubAllGlobals()
    await expect(keepCovers([ONE])).resolves.toBeUndefined()
    expect(await readKeptCover(ONE)).toBeNull()
  })
})
