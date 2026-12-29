/**
 * <b>The panel of a work says what I have and what I miss, in words read on screen.</b>
 *
 * A total nobody knows is never guessed; a paused work keeps its gaps drawn but
 * stops counting them; a missing element is named by what a click does, and
 * no element carries a word of state; removing takes two clicks, in place.
 */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { WorkDto, WorkElementDto } from '@/common/types/api'
import { GrilleElements } from './GrilleElements'
import { PanneauOeuvre, StatutCollection, TotalOeuvre } from './PanneauOeuvre'
import { gesteJeLAi } from './elementsOeuvre'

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
    toCheck: false,
    ...options,
  }
}

function grille(work: WorkDto, props: Partial<Parameters<typeof GrilleElements>[0]> = {}) {
  return (
    <GrilleElements
      elements={work.elements}
      forme="aspect-[2/3]"
      jaquetteOeuvre={null}
      gesteDe={(e) => gesteJeLAi(e, true)}
      onJeLAi={() => undefined}
      onRetirer={() => undefined}
      immobile={work.collectorStatus !== 'ONGOING'}
      consultation={false}
      enCours={new Set()}
      {...props}
    />
  )
}

describe('the panel of a work', () => {
  it('shows the count over the known total and what is missing', () => {
    const work = oeuvre()
    render(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.getByText('1 sur 6')).toBeInTheDocument()
    expect(screen.getByText('Il t’en manque 5')).toBeInTheDocument()
  })

  it('says the count in words for a screen reader, not in bare figures', () => {
    const work = oeuvre()
    render(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.getByText('1 possédé sur 6')).toBeInTheDocument()
    expect(screen.getByText('1 sur 6')).toHaveAttribute('aria-hidden', 'true')
  })


  it('never guesses a total nobody knows', () => {
    const work = oeuvre({ totalCount: null, totalKnown: false, missingCount: 0 })
    render(
      <PanneauOeuvre
        work={work}
        consultation={false}
        total={<TotalOeuvre total={null} provenance={null} editable={false} enCours={false} erreur={null} onEnregistrer={async () => undefined} />}
        grille={grille(work)}
      />,
    )
    expect(screen.getByText('1', { selector: 'p > span' })).toBeInTheDocument()
    expect(screen.getByText('1 possédé, total inconnu')).toBeInTheDocument()
    expect(screen.queryByText(/\d+ sur \d+/)).not.toBeInTheDocument()
    expect(screen.getByText('total inconnu')).toBeInTheDocument()
  })

  it('keeps the same text once paused, and still draws the gaps (owner, 2026-12-10)', () => {
    const work = oeuvre({ collectorStatus: 'PAUSED', missingCount: 0 })
    render(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    // Its one drawn gap, said as while ongoing.
    expect(screen.getByText('Il t’en manque 1')).toBeInTheDocument()
    expect(screen.queryByText(/ne compte plus|Clique/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Tome 2 : je l'ai" })).toBeInTheDocument()
  })

  it('counts nothing on a work that is a single object, not even "1 sur 1" (A-20)', () => {
    const jeu: WorkElementDto = { ...tome(1, 'OWNED'), key: 'work', label: 'Hades', number: null }
    const autour: WorkElementDto = { ...tome(2, 'MISSING'), key: 'variant-h2', label: 'Hades II', optional: true, countedAsMissing: false }
    const work = oeuvre({ ownedCount: 1, totalCount: 1, missingCount: 0, elements: [jeu, autour] })
    render(<PanneauOeuvre work={work} consultation={false} total={<p>1 tome</p>} grille={grille(work)} />)
    expect(screen.queryByText(/\d+ sur \d+|possédé|Complet|1 tome/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hades' })).toBeInTheDocument()
  })

  it('counts nothing on a finished series of one volume, but keeps the count while it goes on (A-20)', () => {
    const work = oeuvre({ ownedCount: 1, totalCount: 1, missingCount: 0, elements: [tome(1, 'OWNED')] })
    const { rerender } = render(<PanneauOeuvre work={work} terminee consultation={false} total={null} grille={grille(work)} />)
    expect(screen.queryByText(/\d+ sur \d+|possédé|Complet/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tome 1' })).toBeInTheDocument()
    rerender(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.getByText('1 sur 1')).toBeInTheDocument()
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
    const { unmount } = render(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.getByText('2 extensions chez toi')).toBeInTheDocument()
    expect(screen.getByText('Il en existe 3')).toBeInTheDocument()
    expect(screen.queryByText(/\d+ sur \d+|Complet|manque/)).not.toBeInTheDocument()
    unmount()
    // Not read on BoardGameGeek: how many exist is not known, so it is not said.
    render(<PanneauOeuvre work={{ ...work, elementsSource: { ...work.elementsSource!, fallback: true } }} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.queryByText(/Il en existe/)).not.toBeInTheDocument()
  })

  it('says the next release', () => {
    const work = oeuvre({
      nextRelease: { date: '2026-12-04', precision: 'DAY', label: 'Tome 7', volumeNumber: 7, price: null },
    })
    render(<PanneauOeuvre work={work} consultation={false} total={null} grille={grille(work)} />)
    expect(screen.getByText('Tome 7 · vendredi 4 décembre')).toBeInTheDocument()
  })

  it('shows a visitor the catalog, with no count of a collection', () => {
    const work = oeuvre({ ownedCount: 0 })
    render(<PanneauOeuvre work={work} consultation total={null} grille={grille(work, { consultation: true })} />)
    expect(screen.getByText('6 au catalogue')).toBeInTheDocument()
    expect(screen.queryByText(/manque/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Tome 2')).toBeInTheDocument()
  })
})

describe('the grid of the elements', () => {
  it('folds a long series after the next three volumes, and unfolds it in one click (A-20)', () => {
    const serie = Array.from({ length: 110 }, (_, i) => tome(i + 1, i === 0 ? 'OWNED' : 'MISSING'))
    render(grille(oeuvre({ elements: serie })))
    const noms = () => screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)
    expect(screen.getByRole('button', { name: "Tome 4 : je l'ai" })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: "Tome 5 : je l'ai" })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voir les 106 autres' }))
    expect(screen.getByRole('button', { name: "Tome 110 : je l'ai" })).toBeInTheDocument()
    expect(noms()).toContain('Réduire la liste')
  })

  it('never folds the gaps before the last volume owned, nor a series where nothing is owned', () => {
    const trous = Array.from({ length: 12 }, (_, i) => tome(i + 1, i === 11 ? 'OWNED' : 'MISSING'))
    const { unmount } = render(grille(oeuvre({ elements: trous })))
    expect(screen.getByRole('button', { name: "Tome 2 : je l'ai" })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /autres/ })).not.toBeInTheDocument()
    unmount()
    render(grille(oeuvre({ elements: Array.from({ length: 12 }, (_, i) => tome(i + 1, 'MISSING')) })))
    expect(screen.queryByRole('button', { name: /autres/ })).not.toBeInTheDocument()
  })

  it('names a missing element by what a click does, and adds it in one click', () => {
    const onJeLAi = vi.fn()
    render(grille(oeuvre(), { onJeLAi }))
    fireEvent.click(screen.getByRole('button', { name: "Tome 2 : je l'ai" }))
    expect(onJeLAi).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-2' }))
  })

  it('writes no word of state under any element', () => {
    render(grille(oeuvre()))
    expect(screen.queryByText(/manquant|possédé|en pause|voulu/i)).not.toBeInTheDocument()
  })

  it('removes an owned element only on the second click, in place', () => {
    const onRetirer = vi.fn()
    render(grille(oeuvre(), { onRetirer }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    expect(onRetirer).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Garder' }))
    expect(screen.queryByRole('button', { name: 'Retirer Tome 1' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Retirer Tome 1' }))
    expect(onRetirer).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-1' }))
  })

  it('offers no removal of an owned element whose copy lives elsewhere', () => {
    const onRetirer = vi.fn()
    render(grille(oeuvre(), { onRetirer, peutRetirer: () => false }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    expect(screen.queryByRole('button', { name: 'Retirer Tome 1' })).not.toBeInTheDocument()
    expect(onRetirer).not.toHaveBeenCalled()
  })

  it('fans out the arc of an owned volume: see it, remove it in two clicks', () => {
    const onVoir = vi.fn()
    const onRetirer = vi.fn()
    const work = oeuvre({ elements: [{ ...tome(1, 'OWNED'), variantId: 'v1' }, tome(2, 'MISSING')] })
    render(grille(work, { onVoir, onRetirer }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    const arc = screen.getByRole('group', { name: 'Actions du tome' })
    expect(within(arc).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Voir le tome 1',
      'Retirer Tome 1',
    ])
    // Removing destroys: the first click only arms it.
    fireEvent.click(screen.getByRole('button', { name: 'Retirer Tome 1' }))
    expect(onRetirer).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer le retrait du tome 1' }))
    expect(onRetirer).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-1' }))
    // Each action folds the arc.
    expect(screen.queryByRole('group', { name: 'Actions du tome' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Voir le tome 1' }))
    expect(onVoir).toHaveBeenCalled()
  })

  it('fans out the arc of a missing volume instead of adding it at once', () => {
    const onJeLAi = vi.fn()
    const onJeLeVeux = vi.fn()
    render(grille(oeuvre(), { onVoir: vi.fn(), onJeLAi, onJeLeVeux }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 2, manquant' }))
    expect(onJeLAi).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Je veux le tome 2' }))
    expect(onJeLeVeux).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 2, manquant' }))
    fireEvent.click(screen.getByRole('button', { name: "J'ai le tome 2" }))
    expect(onJeLAi).toHaveBeenCalledWith(expect.objectContaining({ key: 'volume-2' }))
  })

  it('shows the cover of a missing volume when it is known, never the cover of the work', () => {
    const work = oeuvre({ elements: [tome(1, 'OWNED'), { ...tome(2, 'MISSING'), coverImageUrl: 'https://x/t2.jpg' }, tome(3, 'MISSING')] })
    render(grille(work, { onVoir: vi.fn(), jaquetteOeuvre: 'https://x/serie.jpg' }))
    const images = (nom: string) =>
      [...(screen.getByRole('button', { name: nom }).querySelectorAll('img'))].map((img) => img.getAttribute('src'))
    expect(images('Tome 2, manquant')).toEqual(['https://x/t2.jpg'])
    // No cover known: the empty slot, not a borrowed cover.
    expect(images('Tome 3, manquant')).toEqual([])
  })

  it('folds the arc with Escape or a click elsewhere', () => {
    render(grille(oeuvre(), { onVoir: vi.fn() }))
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Actions du tome' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tome 1' }))
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('group', { name: 'Actions du tome' })).not.toBeInTheDocument()
  })

  it('offers no click on a missing element that nothing can own', () => {
    render(grille(oeuvre(), { gesteDe: () => null }))
    expect(screen.queryByRole('button', { name: /je l'ai/ })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Tome 2' })).toBeInTheDocument()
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

describe('the collector status', () => {
  it('is one switch: on, the gaps count; off, the series stays as it is', () => {
    const onChoisir = vi.fn()
    const { rerender } = render(<StatutCollection statut="ONGOING" enCours={false} onChoisir={onChoisir} />)
    expect(screen.getByRole('switch', { name: 'Je la complète' })).toBeChecked()
    fireEvent.click(screen.getByRole('switch'))
    expect(onChoisir).toHaveBeenLastCalledWith('DROPPED')
    rerender(<StatutCollection statut="PAUSED" enCours={false} onChoisir={onChoisir} />)
    expect(screen.getByRole('switch')).not.toBeChecked()
    fireEvent.click(screen.getByRole('switch'))
    expect(onChoisir).toHaveBeenLastCalledWith('ONGOING')
  })
})
