/**
 * <b>What becomes wrong when something is added or removed.</b>
 *
 * Five screens copied their own list of invalidations, and the five
 * differed: in Batch 51, adding a volume left Ma collection on the old count
 * because a key was missing in one place out of five. A forgotten key breaks
 * nothing visible - the screen simply shows the previous state, which is
 * exactly the kind of bug that takes weeks to believe.
 *
 * <p>These tests therefore check the <b>prefixes</b>, not the leaf keys:
 * `['entities']` must cover the search AND each detail page. Checking
 * `entities.detail(id)` here would record the opposite of the rule.
 */
import { describe, expect, it, vi } from 'vitest'
import type { QueryClient } from '@tanstack/react-query'
import {
  invalidateAfterCollectorStatus,
  invalidateAfterFollowedEdition,
  invalidateAfterPurchaseAnalysis,
  invalidateAfterReferenceEdition,
  invalidateAfterWorkLooks,
  invaliderApresEnvie,
  invaliderApresExperience,
  invaliderApresPossession,
  invaliderApresSuivi,
} from './invalidations'
import { queryKeys } from './queryKeys'

/** A client reduced to what these functions ask of it. */
function clientEspion() {
  const invalidateQueries = vi.fn()
  return {
    client: { invalidateQueries } as unknown as QueryClient,
    /** The invalidated prefixes, flattened to be read at a glance. */
    prefixes: () => invalidateQueries.mock.calls.map(([arg]) => (arg.queryKey as unknown[]).join('/')),
  }
}

describe('after an ownership', () => {
  it('invalidates the catalog, the ownerships and the progress', () => {
    const { client, prefixes } = clientEspion()

    invaliderApresPossession(client)

    // Owning the work of a piece removes the follow (one state at a time), and
    // the calendar only shows the follow: both become wrong too. Every insight
    // (stats, value, timeline...) counts what we own, and so do the series
    // that are near complete.
    expect(prefixes()).toEqual([
      'entities',
      'followedWorks',
      'ownerships',
      // Buying closes the wish.
      'wishlist',
      'insights',
      'purchaseAnalysis/nearCompleteSuggestions',
      'works',
      'purchases',
      'share/friends/activity',
      // A new work waits on the board of its category.
      'tierLists',
      'share/my-space',
    ])
    expect(queryKeys.insights.value.slice(0, 1)).toEqual(['insights'])
    expect(queryKeys.insights.stats.slice(0, 1)).toEqual(['insights'])
  })
})

describe('after a wish', () => {
  it('invalidates the wishes, the catalog AND the progress', () => {
    // A wish placed on a VOLUME makes this volume exist in the catalog: the
    // detail page and the progress change without any ownership having moved.
    // The original single `invalidateQueries(wishlist)` let the grid ignore
    // the volume until a reload.
    const { client, prefixes } = clientEspion()

    invaliderApresEnvie(client)

    // Wanting the whole work removes the follow: the follow and the calendar follow.
    expect(prefixes()).toEqual([
      'wishlist',
      'followedWorks',
      'insights/releases',
      'entities',
      'insights/progress',
      'works',
      'purchases/toBuy',
      'share/my-space',
    ])
  })
})

describe('the prefixes themselves', () => {
  it('are prefixes, not leaf keys', () => {
    // This is what lets a screen not know WHICH data it touches:
    // `['entities']` carries the search and each detail page, and
    // `['insights','progress']` also carries the progress of a work.
    expect(queryKeys.entities.detail('berserk').slice(0, 1)).toEqual(queryKeys.entities.all)
    expect(queryKeys.entities.search({ q: 'ber' }).slice(0, 1)).toEqual(queryKeys.entities.all)
    expect(queryKeys.insights.progressOf('berserk').slice(0, 2)).toEqual(queryKeys.insights.progress)
    // `['works']` carries one work, the list and the summary.
    expect(queryKeys.works.detail('berserk').slice(0, 1)).toEqual(queryKeys.works.all)
    expect(queryKeys.works.list.slice(0, 1)).toEqual(queryKeys.works.all)
    expect(queryKeys.works.summary.slice(0, 1)).toEqual(queryKeys.works.all)
  })
})

describe('after a follow', () => {
  it('invalidates the follow, the wish it may have removed, the catalog and the calendar', () => {
    const { client, prefixes } = clientEspion()
    invaliderApresSuivi(client)
    expect(prefixes()).toEqual([
      'followedWorks',
      'wishlist',
      'entities',
      'insights/releases',
      'works',
      'purchases/toBuy',
      'share/my-space',
    ])
  })
})

describe('after something lived with a work', () => {
  it('invalidates the log, the figures counted on it, the profile and what friends see', () => {
    const { client, prefixes } = clientEspion()
    invaliderApresExperience(client)
    expect(prefixes()).toEqual(['experiences', 'insights', 'share/my-space', 'share/friends/activity'])
  })
})

describe('after a purchase analysis', () => {
  it('invalidates the history and every market observation', () => {
    const { client, prefixes } = clientEspion()
    invalidateAfterPurchaseAnalysis(client)
    // The server saves the analysis AND the prices it read from the listing.
    // The cost to complete a series is estimated from those prices.
    expect(prefixes()).toEqual([
      'purchaseAnalysis/history',
      'purchaseAnalysis/marketObservations',
      'purchaseAnalysis/completeness',
      'purchaseAnalysis/nearCompleteSuggestions',
    ])
    expect(queryKeys.purchaseAnalysis.marketObservations('ed-1').slice(0, 2)).toEqual(['purchaseAnalysis', 'marketObservations'])
    expect(queryKeys.purchaseAnalysis.completeness('Berserk', 'Deluxe', [1]).slice(0, 2)).toEqual([
      'purchaseAnalysis',
      'completeness',
    ])
  })
})

describe('after a collector status', () => {
  it('invalidates every work, so the missing counts follow', () => {
    const { client, prefixes } = clientEspion()

    invalidateAfterCollectorStatus(client)

    expect(prefixes()).toEqual(['works', 'purchases/toBuy', 'insights/releases'])
  })
})

describe('after a followed edition', () => {
  it('invalidates what the edition decides: missing volumes, what to buy, releases', () => {
    const { client, prefixes } = clientEspion()

    invalidateAfterFollowedEdition(client, 'e1')

    expect(prefixes()).toEqual(
      expect.arrayContaining(['followedEdition/e1', 'works', 'purchases/toBuy', 'insights/releases', 'insights/progress']),
    )
  })
})

describe('after a reference edition', () => {
  it('invalidates every edition list and picker, the lookups and the X/Y', () => {
    const { client, prefixes } = clientEspion()

    invalidateAfterReferenceEdition(client)

    // The prefix covers both the full list and the per-series search of the picker.
    expect(queryKeys.purchaseAnalysis.allEditions.slice(0, 2).join('/')).toBe('purchaseAnalysis/editions')
    expect(queryKeys.purchaseAnalysis.editionSearch('Naruto').slice(0, 2).join('/')).toBe('purchaseAnalysis/editions')
    expect(prefixes()).toEqual(
      expect.arrayContaining(['purchaseAnalysis/editions', 'purchaseAnalysis/edition', 'insights/progress', 'works']),
    )
  })
})

describe('after a new title or cover', () => {
  it('invalidates the work lists, not only the work page', () => {
    const { client, prefixes } = clientEspion()

    invalidateAfterWorkLooks(client)

    expect(prefixes()).toEqual(['entities', 'works', 'tierLists', 'share/my-space'])
  })
})
