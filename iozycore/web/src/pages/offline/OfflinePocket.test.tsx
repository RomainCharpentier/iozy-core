import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { PocketWorkDto, ToBuyLineDto } from '@/common/types/api'
import { typeDeCollection } from '@/test/fixtures'
import { OfflinePocket } from './OfflinePocket'

const ONE_PIECE: PocketWorkDto = {
  entityId: 'op',
  entityTypeId: 'manga',
  title: 'One Piece',
  ownedCount: 7,
  totalCount: null,
  wishedCount: 0,
  ownedNumbers: [1, 2, 3, 4, 5, 7, 8],
  missingNumbers: [6],
  ownedLabels: [],
}

const MANGA = typeDeCollection('MANGA', 'Mangas')
const GAME = typeDeCollection('VIDEO_GAME', 'Jeux vidéo')

function line(partial: Partial<ToBuyLineDto>, elements: [string, number | null][]): ToBuyLineDto {
  return {
    entityId: 'op', entityTypeId: MANGA.id, title: 'One Piece', coverImageUrl: null, kind: 'COMPLETE',
    collectorStatus: 'ONGOING', releaseDate: null, releasePrecision: null,
    ...partial,
    elements: elements.map(([label, number]) => ({
      key: label, label, number, coverImageUrl: null, state: 'MISSING', releaseDate: partial.releaseDate ?? null,
    })),
  }
}

function rendre(toBuy: ToBuyLineDto[] = []) {
  render(
    <OfflinePocket
      copy={{ savedAt: '2026-11-19T11:10:00.000Z', works: [ONE_PIECE], toBuy, types: [MANGA, GAME] }}
      message="Le serveur ne répond pas."
      onRetry={vi.fn()}
      retrying={false}
    />,
  )
}

describe('OfflinePocket', () => {
  it('says it is a copy, with its date', () => {
    rendre()
    expect(screen.getByText('Le serveur ne répond pas.')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Un titre…')).toBeInTheDocument()
    expect(screen.getByText(/^Copie du/).parentElement).toHaveTextContent(/Copie du 19 nov\./)
  })

  it('answers "do I have it" from the copy', () => {
    rendre()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Chercher dans la copie' }), { target: { value: 'one' } })
    expect(screen.getByText('Tu as : 1 à 5, 7, 8 · il te manque : 6')).toBeInTheDocument()
  })

  it('says a title is not there, without pretending it is certain', () => {
    rendre()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Chercher dans la copie' }), { target: { value: 'Akira' } })
    expect(screen.getByText('Pas dans ta collection ni tes envies, d’après cette copie.')).toBeInTheDocument()
  })

  it('opens on what to look for in a shop, one category at a time', () => {
    rendre([
      line({}, [['Tome 6', 6], ['Tome 9', 9]]),
      line({ entityId: 'dd', title: 'Dandadan' }, [['Tome 2', 2]]),
      line({ entityId: 'el', title: 'Elden Ring', entityTypeId: GAME.id, kind: 'WISH' }, [['PS5', null]]),
    ])
    expect(screen.getByRole('heading', { name: 'Mangas 3' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'One Piece : 6, 9' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Elden Ring/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Jeux vidéo' }))
    expect(screen.getByRole('heading', { name: 'Jeux vidéo 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Elden Ring : PS5' })).toBeInTheDocument()
  })

  it('names every expansion to find of the game that was pressed', () => {
    rendre([line({}, [['Armada', null], ['Babel', null]])])
    fireEvent.click(screen.getByRole('button', { name: 'One Piece : Armada, Babel' }))
    expect(screen.getByText('À trouver : Armada, Babel')).toBeInTheDocument()
  })

  it('finds an expansion still to buy by its name, not every series by the word "tome"', () => {
    rendre([line({}, [['Armada', null], ['Tome 6', 6]])])
    const search = () => screen.getByRole('searchbox', { name: 'Chercher dans la copie' })
    fireEvent.click(screen.getByRole('button', { name: 'Chercher' }))
    fireEvent.change(search(), { target: { value: 'armada' } })
    expect(screen.getByText('À trouver : Armada')).toBeInTheDocument()
    fireEvent.change(search(), { target: { value: 'tome' } })
    expect(screen.getByText(/^Pas dans ta collection/)).toBeInTheDocument()
  })

  it('finds the pressed cover by its work, even when its title has no letter the search reads', () => {
    render(
      <OfflinePocket
        copy={{ savedAt: '2026-11-19T11:10:00.000Z', works: [{ ...ONE_PIECE, title: 'ワンピース' }], toBuy: [line({ title: 'ワンピース' }, [['Tome 6', 6]])], types: [MANGA] }}
        message=""
        onRetry={vi.fn()}
        retrying={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'ワンピース : 6' }))
    expect(screen.getByText('Tu as : 1 à 5, 7, 8 · il te manque : 6')).toBeInTheDocument()
  })

  it('names the wished volumes a paused series does not count as missing', () => {
    rendre([line({ kind: 'WISH' }, [['Tome 9', 9], ['Tome 10', 10], ['Tome 11', 11], ['Tome 12', 12]])])
    fireEvent.click(screen.getByRole('button', { name: 'One Piece : 9, 10, 11, 12' }))
    expect(screen.getByText('À trouver : 9, 10, 11, 12')).toBeInTheDocument()
  })

  it('leaves out what no shop sells yet', () => {
    rendre([
      line({}, [['Tome 6', 6]]),
      line({ entityId: 'dd', title: 'Dandadan', kind: 'UPCOMING', releaseDate: '2999-01-01', releasePrecision: 'DAY' }, [['Tome 2', 2]]),
    ])
    expect(screen.getByRole('button', { name: 'One Piece : 6' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Dandadan/ })).not.toBeInTheDocument()
  })

  it('says what is already owned of the cover that was pressed', () => {
    rendre([line({}, [['Tome 6', 6]])])
    fireEvent.click(screen.getByRole('button', { name: 'One Piece : 6' }))
    expect(screen.getByText('Tu as : 1 à 5, 7, 8 · il te manque : 6')).toBeInTheDocument()
  })
})
