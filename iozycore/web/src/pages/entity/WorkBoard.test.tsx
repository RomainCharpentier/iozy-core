/**
 * <b>The top of the page of a work: what I have, what I miss, and choosing before acting.</b>
 *
 * A total nobody knows is never guessed; a paused work keeps its gaps drawn; a
 * click on an element only chooses it, the row above the grid registers; removing
 * takes two clicks, in place.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OwnershipResponse, WorkDto, WorkElementDto } from '@/common/types/api'
import { gesteJeLAi, layoutOf } from './elementsOeuvre'
import { WorkBoard } from './WorkBoard'
import { TotalOeuvre, WorkCount } from './WorkCount'

function tome(numero: number, etat: WorkElementDto['state']): WorkElementDto {
  return {
    key: `volume-${numero}`,
    label: `Tome ${numero}`,
    number: numero,
    coverImageUrl: null,
    state: etat,
    releaseDate: null,
    variantId: null,
    ownershipId: etat === 'OWNED' ? `o-${numero}` : null,
    countedAsMissing: etat === 'MISSING',
    optional: false,
    linkedEntityId: null,
  }
}

function oeuvre(options: Partial<WorkDto> = {}): WorkDto {
  return {
    entityId: 'e',
    entityTypeId: 't',
    title: 'Vagabond',
    coverImageUrl: null,
    collectorStatus: 'ONGOING',
    ownedCount: 1,
    totalCount: 6,
    missingCount: 5,
    totalKnown: true,
    elements: [tome(1, 'OWNED'), tome(2, 'MISSING')],
    nextRelease: null,
    lastMovedAt: null,
    collectorStatusChosen: true,
    elementsSource: null,
    editions: [],
    edition: null,
    toCheck: false,
    ...options,
  }
}

function count(work: WorkDto, props: Partial<Parameters<typeof WorkCount>[0]> = {}) {
  return <WorkCount work={work} consultation={false} total={null} {...props} />
}

function board(work: WorkDto, props: Partial<Parameters<typeof WorkBoard>[0]> = {}) {
  const { whole, pieces } = layoutOf(work, false, work.elements.some((e) => e.number !== null))
  return (
    <WorkBoard
      title={work.title}
      pieces={pieces}
      whole={whole}
      shape="aspect-[2/3]"
      workCover={null}
      coverRef={{ current: null }}
      head={null}
      readOnly={false}
      busy={new Set()}
      gestureOf={(e) => gesteJeLAi(e, true)}
      onOwn={() => undefined}
      onOwnMany={async () => undefined}
      isWanted={(e) => e.state === 'WANTED'}
      onWant={() => undefined}
      onRemove={() => undefined}
      canRemove={() => true}
      {...props}
    />
  )
}

const read = (container: HTMLElement) => container.textContent?.replace(/\s+/g, ' ')
const press = (name: string | RegExp, options = {}) => fireEvent.click(screen.getByRole('button', { name }), options)
const actions = () => within(screen.getByRole('group', { name: 'Actions' }))
const series = (length: number, owned: number[] = [1]) => oeuvre({ elements: Array.from({ length }, (_, i) => tome(i + 1, owned.includes(i + 1) ? 'OWNED' : 'MISSING')) })

describe('the count of a work', () => {
  it('shows the count over the known total and what is missing, in words for a screen reader', () => {
    const { container } = render(count(oeuvre()))
    expect(read(container)).toContain('1 sur 6')
    expect(screen.getByText('1 possédé sur 6')).toBeInTheDocument()
    expect(screen.getByText('Il t’en manque 5')).toBeInTheDocument()
  })

  it('never guesses a total nobody knows', () => {
    const work = oeuvre({ totalCount: null, totalKnown: false, missingCount: 0 })
    const { container } = render(count(work, { total: <TotalOeuvre total={null} provenance={null} editable={false} enCours={false} erreur={null} onEnregistrer={async () => undefined} /> }))
    expect(screen.getByText('1 possédé, total inconnu')).toBeInTheDocument()
    expect(read(container)).not.toMatch(/\d+ sur \d+/)
    expect(screen.getByText('total inconnu')).toBeInTheDocument()
  })

  it('says that a series is paused, and still its gaps', () => {
    render(count(oeuvre({ collectorStatus: 'PAUSED', missingCount: 0 })))
    expect(screen.getByText('Il t’en manque 1')).toBeInTheDocument()
    expect(screen.getByText('en pause')).toBeInTheDocument()
  })

  it('counts nothing on a single object, and says since when it is here (A-20)', () => {
    const jeu: WorkElementDto = { ...tome(1, 'OWNED'), key: 'work', label: 'Hades', number: null }
    const autour: WorkElementDto = { ...tome(2, 'MISSING'), key: 'igdb-2', label: 'Hades II', number: null, optional: true, countedAsMissing: false }
    const work = oeuvre({ ownedCount: 1, totalCount: 1, missingCount: 0, elements: [jeu, autour] })
    const copy = { id: 'o', acquiredAt: '2025-03-14', purchasePrice: 24.5 } as OwnershipResponse
    const { container } = render(count(work, { copy }))
    expect(read(container)).toMatch(/Chez toi ?depuis mars 2025 · 24,50/)
    expect(read(container)).not.toMatch(/\d+ sur \d+|possédé|Complet/)
  })

  it('counts nothing on a finished series of one volume, but keeps the count while it goes on (A-20)', () => {
    const work = oeuvre({ ownedCount: 1, totalCount: 1, missingCount: 0, elements: [tome(1, 'OWNED')] })
    const { container, rerender } = render(count(work, { terminee: true }))
    expect(read(container)).toBe('')
    rerender(count(work))
    expect(read(container)).toContain('1 sur 1')
  })

  it('counts the expansions of a game, never "complete" nor a fraction (A-20)', () => {
    const jeu: WorkElementDto = { ...tome(1, 'OWNED'), key: 'work', label: 'Terraforming Mars', number: null }
    const extension = (cle: string, etat: WorkElementDto['state']): WorkElementDto => ({ ...tome(2, etat), key: cle, label: cle, number: null })
    const work = oeuvre({
      ownedCount: 3,
      totalCount: 3,
      missingCount: 0,
      elements: [jeu, extension('Prélude', 'OWNED'), extension('Venus Next', 'OWNED'), extension('Colonies', 'MISSING')],
      elementsSource: { provider: 'BGG', fallback: false, note: null, groupName: null, scope: null },
    })
    const { container, rerender } = render(count(work))
    expect(read(container)).toContain('2 extensions chez toi')
    expect(screen.getByText('il en existe 3')).toBeInTheDocument()
    expect(read(container)).not.toMatch(/\d+ sur \d+|Complet|manque/)
    // Not read on BoardGameGeek: how many exist is not known, so it is not said.
    rerender(count({ ...work, elementsSource: { ...work.elementsSource!, fallback: true } }))
    expect(read(container)).not.toMatch(/il en existe/)
  })

  it('says the next release', () => {
    render(count(oeuvre({ nextRelease: { date: '2026-12-04', precision: 'DAY', label: 'Tome 7', volumeNumber: 7, price: null } })))
    expect(screen.getByText('Tome 7 · vendredi 4 décembre')).toBeInTheDocument()
  })

  it('shows a visitor the catalog, with no count of a collection', () => {
    const { container } = render(count(oeuvre({ ownedCount: 0 }), { consultation: true }))
    expect(read(container)).toBe('6 au catalogue')
  })
})

describe('choosing an element, then acting', () => {
  it('has the next missing volume chosen from the start, and a click only chooses', () => {
    const onOwn = vi.fn()
    render(board(series(6), { onOwn }))
    expect(actions().getByText('Tome 2')).toBeInTheDocument()
    press('Tome 4, manquant')
    expect(onOwn).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Tome 4, manquant' })).toHaveAttribute('aria-pressed', 'true')
    press('J’ai le 4')
    expect(onOwn).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'volume-4' }))
    // Then the next one again.
    expect(actions().getByText('Tome 2')).toBeInTheDocument()
  })

  it('wishes the chosen one, and opens its page', () => {
    const onWant = vi.fn()
    const onSee = vi.fn()
    render(board(series(6), { onWant, onSee }))
    press('Tome 3, manquant')
    press('Je le veux')
    expect(onWant).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-3' }))
    press('Voir le tome 3')
    expect(onSee).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-3' }))
  })

  it('removes an owned volume only on the second click, in place', () => {
    const onRemove = vi.fn()
    render(board(series(6), { onRemove }))
    press('Tome 1')
    press('Retirer')
    expect(onRemove).not.toHaveBeenCalled()
    press('Garder')
    expect(screen.queryByRole('button', { name: 'Confirmer le retrait' })).not.toBeInTheDocument()
    press('Retirer')
    // Another volume chosen meanwhile is never the one removed by the second click.
    press('Tome 2, manquant')
    press('Tome 1')
    expect(screen.queryByRole('button', { name: 'Confirmer le retrait' })).not.toBeInTheDocument()
    press('Retirer')
    press('Confirmer le retrait')
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'volume-1' }))
  })

  it('offers no removal of an element whose copy lives elsewhere, and no add that nothing can do', () => {
    render(board(series(3), { canRemove: () => false, gestureOf: () => null }))
    expect(screen.queryByRole('button', { name: /J’ai/ })).not.toBeInTheDocument()
    press('Tome 1')
    expect(screen.queryByRole('button', { name: 'Retirer' })).not.toBeInTheDocument()
  })

  it('chooses a range with Shift, leaving out what is owned', async () => {
    const onOwnMany = vi.fn(async () => undefined)
    render(board(series(8, [1, 4]), { onOwnMany }))
    press('Tome 6, manquant', { shiftKey: true })
    expect(actions().getByText('Tomes 2 à 3 et 5 à 6')).toBeInTheDocument()
    press('J’ai les 2 à 3 et 5 à 6')
    expect(onOwnMany).toHaveBeenCalledExactlyOnceWith([2, 3, 5, 6])
    await waitFor(() => expect(actions().getByText('Tome 2')).toBeInTheDocument())
  })

  it('chooses several without a keyboard, and takes one back with a second tap', () => {
    const onWantMany = vi.fn()
    render(board(series(8), { onWantMany }))
    press('Choisir plusieurs tomes')
    press('Tome 5, manquant')
    press('Tome 3, manquant')
    press('Je les veux')
    expect(onWantMany).toHaveBeenCalledExactlyOnceWith([2, 4, 5])
  })

  it('takes one volume only on a double click, though the next one is chosen in between', () => {
    const onOwn = vi.fn()
    render(board(series(6), { onOwn }))
    press('Tome 5, manquant')
    press('J’ai le 5', { detail: 1 })
    press('J’ai le 2', { detail: 2 })
    expect(onOwn).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'volume-5' }))
  })

  it('never proposes a volume set aside with "Pas ce tome"', () => {
    render(board(series(6), { setAside: new Set(['volume-2']) }))
    expect(actions().getByText('Tome 3')).toBeInTheDocument()
  })

  it('goes back to the whole work with a second click on the chosen element', () => {
    render(board(series(6)))
    press('Tome 5, manquant')
    press('Tome 5, manquant')
    expect(actions().getByText('Tome 2')).toBeInTheDocument()
  })

  it('goes back to the next one with Escape', () => {
    render(board(series(6)))
    press('Tome 5, manquant')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(actions().getByText('Tome 2')).toBeInTheDocument()
  })

  it('has nothing to do on a complete series until a volume is chosen', () => {
    render(board(series(3, [1, 2, 3]), { onSee: vi.fn() }))
    expect(screen.queryByRole('group', { name: 'Actions' })).not.toBeInTheDocument()
    press('Tome 2')
    expect(actions().getByRole('button', { name: 'Voir le tome 2' })).toBeInTheDocument()
  })

  it('offers a game not owned as a whole, with no grid', () => {
    const onOwn = vi.fn()
    const jeu: WorkElementDto = { ...tome(1, 'MISSING'), key: 'work', label: 'Hades', number: null }
    render(board(oeuvre({ title: 'Hades', elements: [jeu], totalCount: 1 }), { onOwn }))
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    press('Je l’ai')
    expect(onOwn).toHaveBeenCalledWith(expect.objectContaining({ key: 'work' }))
  })

  it('shows a visitor the elements, with nothing to click', () => {
    render(board(series(3), { readOnly: true }))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Tome 2')).toBeInTheDocument()
  })
})

describe('the grid follows the number of elements', () => {
  const covered = (work: WorkDto) => ({ ...work, elements: work.elements.map((e) => ({ ...e, coverImageUrl: `https://x/${e.number}.jpg` })) })
  const images = () => screen.getByRole('list').querySelectorAll('img').length

  it('shows every cover up to forty-eight, and numbers past that', () => {
    const { rerender } = render(board(covered(series(48))))
    expect(images()).toBe(48)
    rerender(board(covered(series(49))))
    expect(images()).toBe(0)
    expect(screen.getByRole('button', { name: 'Tome 49, manquant' })).toBeInTheDocument()
  })

  it('shows the cover of a volume when it is known, never the one of the work', () => {
    const work = oeuvre({ elements: [tome(1, 'OWNED'), { ...tome(2, 'MISSING'), coverImageUrl: 'https://x/2.jpg' }, tome(3, 'MISSING')] })
    render(board(work, { workCover: 'https://x/work.jpg' }))
    const sources = (name: string) => [...screen.getByRole('button', { name }).querySelectorAll('img')].map((img) => img.getAttribute('src'))
    expect(sources('Tome 1')).toEqual([])
    expect(sources('Tome 2, manquant')).toEqual(['https://x/2.jpg'])
    expect(sources('Tome 3, manquant')).toEqual([])
  })

  it('shows the number of an owned volume whose own cover does not load', () => {
    const work = oeuvre({ elements: [{ ...tome(7, 'OWNED'), coverImageUrl: 'https://x/dead.jpg' }] })
    render(board(work, { workCover: 'https://x/work.jpg' }))
    const tile = screen.getByRole('button', { name: 'Tome 7' })
    fireEvent.error(tile.querySelector('img')!)
    expect(tile.querySelector('img')).toBeNull()
    expect(tile.querySelector('[aria-hidden]')).toHaveTextContent('7')
  })

  it('folds a long list of optional expansions, never what is owned', () => {
    const jeu: WorkElementDto = { ...tome(1, 'OWNED'), key: 'work', label: 'Catan', number: null }
    const boxes = Array.from({ length: 30 }, (_, i): WorkElementDto => ({ ...tome(1, i === 29 ? 'OWNED' : 'MISSING'), key: `bgg-${i}`, label: `Boîte ${i}`, number: null, optional: i !== 29 }))
    render(board(oeuvre({ title: 'Catan', elements: [jeu, ...boxes], elementsSource: { provider: 'BGG', fallback: false, note: null, groupName: null, scope: null } })))
    expect(screen.getByRole('button', { name: 'Boîte 29' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Boîte 25, manquant' })).not.toBeInTheDocument()
    press('Voir les 8 autres')
    expect(screen.getByRole('button', { name: 'Boîte 25, manquant' })).toBeInTheDocument()
  })
})

describe('the tile that changes', () => {
  const animate = vi.fn()
  const origin = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
  beforeEach(() => {
    animate.mockClear()
    Element.prototype.animate = function (this: Element) {
      animate(this.getAttribute('data-element-cle'))
      return {} as Animation
    }
  })
  afterEach(() => {
    if (origin) Object.defineProperty(Element.prototype, 'animate', origin)
    else Reflect.deleteProperty(Element.prototype, 'animate')
    vi.unstubAllGlobals()
  })

  it('is the only one to fade, never the whole grid on opening', () => {
    const { rerender } = render(board(series(2)))
    expect(animate).not.toHaveBeenCalled()
    rerender(board(series(2, [1, 2])))
    expect(animate.mock.calls).toEqual([['volume-2']])
  })

  it('stays still under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { rerender } = render(board(series(2)))
    rerender(board(series(2, [1, 2])))
    expect(animate).not.toHaveBeenCalled()
  })
})

describe('the games around a game', () => {
  const jeu: WorkElementDto = { ...tome(1, 'OWNED'), key: 'work', label: 'Hades', number: null }
  const autre: WorkElementDto = { ...tome(2, 'OWNED'), key: 'igdb-2', label: 'Hades II', number: null }
  const source = { fallback: false, note: null, groupName: null, scope: null }

  it('are works of their own even once two of them are owned, unlike expansions', () => {
    const work = oeuvre({ elements: [jeu, autre] })
    expect(layoutOf({ ...work, elementsSource: { ...source, provider: 'IGDB' } }, false, false)).toEqual({ whole: jeu, pieces: [], related: [autre] })
    expect(layoutOf({ ...work, elementsSource: { ...source, provider: 'BGG' } }, false, false)).toEqual({ whole: jeu, pieces: [autre], related: [] })
  })
})

describe('the total of an edition', () => {
  it('is typed in place, then saved as a number', async () => {
    const onEnregistrer = vi.fn(async () => undefined)
    render(<TotalOeuvre total={null} provenance={null} editable enCours={false} erreur={null} onEnregistrer={onEnregistrer} />)
    fireEvent.click(screen.getByRole('button', { name: 'Saisir le total' }))
    fireEvent.change(screen.getByLabelText('Total de l’édition'), { target: { value: '18' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(onEnregistrer).toHaveBeenCalledWith(18)
  })

  it('says the total and where it comes from, and clears it from the correction only', () => {
    const onEnregistrer = vi.fn(async () => undefined)
    render(<TotalOeuvre total={18} provenance="selon toi" editable enCours={false} erreur={null} onEnregistrer={onEnregistrer} />)
    expect(screen.getByText('18 tomes, selon toi')).toBeInTheDocument()
    // Clearing is rare: not a link of its own on the page.
    expect(screen.queryByRole('button', { name: 'Effacer le total' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Corriger le total' }))
    fireEvent.click(screen.getByRole('button', { name: 'Effacer le total' }))
    expect(onEnregistrer).toHaveBeenCalledWith(null)
  })

  it('offers no field when the work is not counted in editions', () => {
    render(<TotalOeuvre total={null} provenance={null} editable={false} enCours={false} erreur={null} onEnregistrer={async () => undefined} />)
    expect(screen.queryByRole('button', { name: 'Saisir le total' })).not.toBeInTheDocument()
  })
})
