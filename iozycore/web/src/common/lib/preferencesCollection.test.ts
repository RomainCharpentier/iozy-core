/**
 * <b>A setting remembered from one visit to the next, and which survives what it reads back.</b>
 *
 * These preferences come from `localStorage`: data that the app does not
 * control: written by a previous version, truncated, edited by hand, or
 * simply refused by the browser in private browsing. Two rules follow from
 * it, and both break silently - the screen just opens on the wrong filter:
 * <ul>
 *   <li>the validation is done <b>field by field</b>: a setting added later,
 *       or a corrupted one, must not make the others fall back to their
 *       default;</li>
 *   <li>writing only replaces what is named - `definir({ affichage })` must not
 *       erase the current filter.</li>
 * </ul>
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { definirPreferencesCollection, usePreferencesCollection } from './preferencesCollection'
import { act, renderHook } from '@testing-library/react'

const CLE = 'iozycore.preferencesCollection'

function lireBrut(): unknown {
  return JSON.parse(localStorage.getItem(CLE) ?? 'null')
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('the reading', () => {
  it('opens on "all / covers" when nothing was ever chosen', () => {
    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'tout', affichage: 'jaquettes' })
  })

  it('reads back what was chosen', () => {
    localStorage.setItem(CLE, JSON.stringify({ filtre: 'envies', vue: 'compact' }))

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'envies', affichage: 'compact' })
  })

  it('does not let a corrupted field carry the others away', () => {
    // The case of a setting renamed between two versions: "grille" no longer
    // exists, but the chosen filter and sort are still valid.
    localStorage.setItem(CLE, JSON.stringify({ filtre: 'completer', vue: 'grille' }))

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'completer', affichage: 'jaquettes' })
  })

  it('opens on the covers for who only ever had the old default', () => {
    localStorage.setItem(CLE, JSON.stringify({ filtre: 'suivies', affichage: 'etageres' }))

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'suivies', affichage: 'jaquettes' })
  })

  it('keeps a view that was chosen by hand under the old name', () => {
    localStorage.setItem(CLE, JSON.stringify({ filtre: 'tout', affichage: 'lignes' }))

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current.affichage).toBe('lignes')
  })

  it('survives a content that is not even JSON', () => {
    localStorage.setItem(CLE, '{ceci nest pas du json')

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'tout', affichage: 'jaquettes' })
  })

  it('survives a valid JSON that is not an object', () => {
    localStorage.setItem(CLE, '"envies"')

    const { result } = renderHook(() => usePreferencesCollection())

    expect(result.current).toMatchObject({ filtre: 'tout' })
  })
})

describe('the writing', () => {
  it('only replaces what is named', () => {
    definirPreferencesCollection({ filtre: 'envies' })
    definirPreferencesCollection({ affichage: 'compact' })

    expect(lireBrut()).toMatchObject({ filtre: 'envies', vue: 'compact' })
  })

  it('updates the screens that are already open, without a reload', () => {
    // Ma collection and the view of a category share the setting: they must
    // follow each other, not each start from their own default.
    const { result } = renderHook(() => usePreferencesCollection())

    act(() => definirPreferencesCollection({ affichage: 'compact' }))

    expect(result.current.affichage).toBe('compact')
  })

  it('leaves the page usable when the storage is refused', () => {
    // Private browsing: `setItem` throws. The intended behavior is explicit
    // in the module - the page does not fall, it simply forgets the choice.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const { result } = renderHook(() => usePreferencesCollection())

    expect(() => act(() => result.current.definir({ filtre: 'envies' }))).not.toThrow()
    expect(result.current.filtre).toBe('tout')
  })
})
