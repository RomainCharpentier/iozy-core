/**
 * <b>Search and add: the answer first, and one click to register it.</b>
 *
 * What breaks here in silence: a work taken for another, a double click that
 * registers twice, a source that is down read as "nothing exists", or a state
 * shown without having read my works.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MetadataCandidateDto, WorkProgressDto } from '@/common/types/api'
import { oeuvre, tag, tome, typeDeCollection } from '@/test/fixtures'
import { SearchPage } from './SearchPage'

const metadata = vi.hoisted(() => ({ searchMetadata: vi.fn(), fetchFrenchTitle: vi.fn(), seriesSansTomesConnues: vi.fn(), detailsOeuvre: vi.fn() }))
vi.mock('@/common/api/metadata', () => metadata)
const api = vi.hoisted(() => ({
  searchEntities: vi.fn(),
  listEntityTypes: vi.fn(),
  listTags: vi.fn(),
  listWorks: vi.fn(),
  fetchWork: vi.fn(),
  acquireElement: vi.fn(),
  listToBuy: vi.fn(),
  getCollectionValue: vi.fn(),
  mutate: vi.fn(),
  addAsync: vi.fn(),
}))
vi.mock('@/common/api/entities', () => ({ searchEntities: api.searchEntities }))
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: api.listEntityTypes }))
vi.mock('@/common/api/tags', () => ({ listTags: api.listTags }))
vi.mock('@/common/api/works', () => ({ listWorks: api.listWorks, fetchWork: api.fetchWork }))
vi.mock('@/common/api/purchases', () => ({ acquireElement: api.acquireElement, listToBuy: api.listToBuy }))
vi.mock('@/common/api/insights', () => ({ getCollectionValue: api.getCollectionValue }))
vi.mock('@/common/hooks/useRegister', async (original) => ({ ...(await original<object>()), useRegister: () => ({ mutate: api.mutate, isPending: false }) }))
vi.mock('@/common/hooks/useWishlist', () => ({ useWishlist: () => ({ entries: [], isPending: false, addAsync: api.addAsync, remove: vi.fn() }) }))
const ideas = vi.hoisted(() => ({ value: { idees: [] as object[], enCours: false } }))
vi.mock('@/common/hooks/useIdees', () => ({ NEWCOMER: 5, useIdees: () => ideas.value }))
const auth = vi.hoisted(() => ({ estInvite: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('./MembresTrouves', () => ({ MembresTrouves: () => null }))

const MANGA = { ...typeDeCollection('MANGA', 'Manga'), hasMetadataProvider: true }
const GAME = { ...typeDeCollection('VIDEO_GAME', 'Jeu vidéo'), hasMetadataProvider: true }

function candidate(title: string, attributes: Record<string, unknown> = {}): MetadataCandidateDto {
  return { externalId: title, source: 'ANILIST', title, imageUrl: `https://covers.example/${title}.jpg`, mediaType: 'Manga', startYear: 2001, attributes: { titleRomaji: title, ...attributes } } as MetadataCandidateDto
}
function mine(title: string, more: Partial<WorkProgressDto> = {}): WorkProgressDto {
  return { entityId: oeuvre({ titre: title }).id, entityTypeId: MANGA.id, title, coverImageUrl: null, collectorStatus: 'ONGOING', ownedCount: 1, totalCount: null, missingCount: 0, wishedCount: 0, nextReleaseDate: null, lastMovedAt: null, ...more }
}

function Address() {
  const { pathname, search } = useLocation()
  return <p data-address>{pathname + search}</p>
}
const address = () => document.querySelector('[data-address]')?.textContent
function open(path = '/add') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Address />
        <Routes>
          <Route path="/add" element={<SearchPage />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
const answer = (title: string) => screen.findByRole('region', { name: title })

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  auth.estInvite = false
  ideas.value = { idees: [], enCours: false }
  window.scrollTo = vi.fn()
  api.listEntityTypes.mockResolvedValue([GAME, MANGA])
  api.searchEntities.mockResolvedValue([])
  api.listTags.mockResolvedValue([])
  api.listWorks.mockResolvedValue([])
  api.addAsync.mockResolvedValue({ id: 'w1' })
  metadata.searchMetadata.mockResolvedValue([])
  metadata.fetchFrenchTitle.mockResolvedValue(null)
  metadata.seriesSansTomesConnues.mockResolvedValue([])
  metadata.detailsOeuvre.mockResolvedValue({})
})

describe('a title typed', () => {
  it('puts the work it names first, and registers the volumes said, once', async () => {
    metadata.searchMetadata.mockImplementation((type: string) =>
      Promise.resolve(type === MANGA.id ? [candidate('Bleach', { totalVolumes: 74, author: 'Tite Kubo' }), candidate('Bleach Gaiden')] : []),
    )
    open('/add?q=bleach')
    const bleach = within(await answer('Bleach'))
    fireEvent.click(bleach.getByRole('button', { name: 'Tous, 74' }))
    const have = bleach.getByRole('button', { name: 'Je l’ai' })
    fireEvent.click(have)
    fireEvent.click(have)
    expect(api.mutate).toHaveBeenCalledTimes(1)
    expect(api.mutate.mock.calls[0][0]).toMatchObject({ work: { title: 'Bleach', type: { id: MANGA.id } }, volumes: 74 })
    // The other results stand under their category, without the work already shown large.
    expect(within(screen.getByRole('region', { name: 'Manga' })).queryByRole('button', { name: 'J’ai Bleach' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'J’ai Bleach Gaiden' })).toBeInTheDocument()
  })

  it('finds a title the installation has while a source is still silent', async () => {
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1)] })])
    metadata.searchMetadata.mockReturnValue(new Promise(() => {}))
    open('/add?q=berserk')
    expect(within(await answer('Berserk')).getByRole('link', { name: 'Voir la fiche' })).toHaveAttribute('href', `/entity/${oeuvre({ titre: 'Berserk' }).id}`)
    // Not all the sources have answered: nothing claims the title does not exist.
    expect(screen.queryByRole('button', { name: /à la main/ })).not.toBeInTheDocument()
  })

  it('says what I have of it instead of offering it again', async () => {
    api.listWorks.mockResolvedValue([mine('Berserk', { ownedCount: 3, totalCount: 42 })])
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id })])
    open('/add?q=berserk')
    const berserk = within(await answer('Berserk'))
    expect(berserk.getByText('3 sur 42 chez toi')).toBeInTheDocument()
    expect(berserk.queryByRole('button', { name: 'Je l’ai' })).not.toBeInTheDocument()
  })

  it('wishes a series by its first volume', async () => {
    metadata.searchMetadata.mockImplementation((type: string) => Promise.resolve(type === MANGA.id ? [candidate('Bleach')] : []))
    open('/add?q=bleach')
    fireEvent.click(within(await answer('Bleach')).getByRole('button', { name: 'Je le veux' }))
    expect(api.addAsync).toHaveBeenCalledWith(expect.objectContaining({ title: 'Bleach', volumeNumber: 1 }))
  })

  it('registers a single object from its cover, and asks how many volumes for a series', async () => {
    metadata.searchMetadata.mockImplementation((type: string) =>
      Promise.resolve(type === MANGA.id ? [candidate('Zelda'), candidate('Zelda Gaiden')] : [candidate('Zelda II')]),
    )
    open('/add?q=zelda')
    fireEvent.click(await screen.findByRole('button', { name: 'J’ai Zelda II' }))
    expect(api.mutate.mock.calls[0][0]).toMatchObject({ work: { title: 'Zelda II' }, volumes: 1 })
    fireEvent.click(screen.getByRole('button', { name: 'J’ai Zelda Gaiden' }))
    expect(api.mutate).toHaveBeenCalledTimes(1)
    expect(within(await answer('Zelda Gaiden')).getByRole('button', { name: 'Je l’ai' })).toBeInTheDocument()
  })

  it('reads "frieren 14" as the volume 14 of the series I have', async () => {
    api.listWorks.mockResolvedValue([mine('Frieren')])
    const element = { key: 'volume-14', label: 'Tome 14', number: 14, coverImageUrl: null, state: 'MISSING', optional: false }
    api.fetchWork.mockResolvedValue({ entityId: mine('Frieren').entityId, elements: [element] })
    api.acquireElement.mockResolvedValue({ ownershipId: 'o1' })
    open('/add?q=frieren 14')
    fireEvent.click(within(await answer('Frieren')).getByRole('button', { name: 'J’ai le 14' }))
    await waitFor(() => expect(api.acquireElement).toHaveBeenCalledWith(mine('Frieren').entityId, 'volume-14'))
  })

  it('prefers the series named to the one that holds its name, and never offers a volume to come', async () => {
    api.listWorks.mockResolvedValue([mine('Boruto Naruto'), mine('Naruto')])
    api.fetchWork.mockImplementation((entityId: string) =>
      Promise.resolve({ entityId, elements: [{ key: 'volume-14', label: 'Tome 14', number: 14, coverImageUrl: null, state: 'UPCOMING', optional: false }] }),
    )
    open('/add?q=naruto 14')
    const naruto = within(await answer('Naruto'))
    expect(naruto.getByRole('link', { name: 'Voir la fiche' })).toBeInTheDocument()
    expect(naruto.queryByRole('button', { name: /J’ai le/ })).not.toBeInTheDocument()
  })

  it('waits for the French title: a work is registered by it', async () => {
    let give: (title: string) => void = () => {}
    metadata.searchMetadata.mockImplementation((type: string) => Promise.resolve(type === MANGA.id ? [candidate('Shingeki no Kyojin')] : []))
    metadata.fetchFrenchTitle.mockReturnValue(new Promise((done) => (give = done)))
    open('/add?q=attaque')
    await waitFor(() => expect(metadata.fetchFrenchTitle).toHaveBeenCalled())
    expect(screen.queryByRole('region', { name: 'Shingeki no Kyojin' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /à la main/ })).not.toBeInTheDocument()
    give("L'Attaque des Titans")
    expect(await answer("L'Attaque des Titans")).toBeInTheDocument()
  })

  it('opens the page when the wish to take back could not be read, instead of adding one', async () => {
    api.listWorks.mockResolvedValue([mine('Berserk', { ownedCount: 0, wishedCount: 1 })])
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id })])
    open('/add?q=berserk')
    fireEvent.click(within(await answer('Berserk')).getByRole('button', { name: 'Je le veux', pressed: true }))
    expect(api.addAsync).not.toHaveBeenCalled()
    expect(address()).toBe(`/entity/${mine('Berserk').entityId}`)
  })

  it('can be added by hand once every source has answered, in the category one says', async () => {
    open('/add?q=Fanzine')
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter « Fanzine » à la main' }))
    expect(screen.getByText('Aucun résultat pour ce titre.')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Ajouter « Fanzine » dans' })).getByRole('link', { name: 'Manga' })).toHaveAttribute(
      'href',
      `/apercu?type=${MANGA.id}&titre=Fanzine&manuel=1`,
    )
  })

  it('leads a barcode to the scan: neither a title to search nor a work to create', async () => {
    open('/add?q=9782811645632')
    expect(await screen.findByRole('link', { name: 'Chercher le code-barres 9782811645632' })).toHaveAttribute('href', '/scan?code=9782811645632')
    await waitFor(() => expect(api.listEntityTypes).toHaveBeenCalled())
    expect(metadata.searchMetadata).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /à la main/ })).not.toBeInTheDocument()
  })
})

describe('what could not be read', () => {
  it('names the source that is down, and asks it again', async () => {
    metadata.searchMetadata.mockImplementation((type: string) => (type === GAME.id ? Promise.reject(new Error('down')) : Promise.resolve([])))
    open('/add?q=zelda')
    const line = await screen.findByText(/a échoué pour Jeu vidéo/)
    expect(screen.queryByText('Aucun résultat pour ce titre.')).not.toBeInTheDocument()
    metadata.searchMetadata.mockResolvedValue([candidate('Zelda')])
    fireEvent.click(within(line).getByRole('button', { name: 'Réessayer' }))
    expect(await answer('Zelda')).toBeInTheDocument()
  })

  it('offers no gesture when my works could not be read', async () => {
    api.listWorks.mockRejectedValue(new Error('down'))
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1)] })])
    open()
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'J’ai Berserk' })).not.toBeInTheDocument()
  })

  it('does not call the catalogue empty when it is down', async () => {
    api.searchEntities.mockRejectedValue(new Error('down'))
    open()
    expect(await screen.findByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
    expect(screen.queryByText('Le catalogue est encore vide.')).not.toBeInTheDocument()
  })
})

describe('nothing typed', () => {
  it('brings together the other ways to add', async () => {
    open()
    const ways = within(await screen.findByRole('navigation', { name: 'Ajouter autrement' }))
    expect(ways.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/scan', '/import-photo', '/import-bgg', '/to-buy/analyse'])
    expect(ways.getByRole('button', { name: 'Cocher ce que j’ai' })).toBeInTheDocument()
  })

  it('shows an idea large, wanted in one click, and asks no source', async () => {
    ideas.value = { idees: ['Vagabond', 'Pluto'].map((title) => ({ title, entityTypeId: MANGA.id, imageUrl: 'https://covers.example/v.jpg', why: null, attributes: {} })), enCours: false }
    open()
    const vagabond = within(await answer('Vagabond'))
    expect(vagabond.getByText(/^Pour toi/)).toBeInTheDocument()
    fireEvent.click(vagabond.getByRole('button', { name: 'Je le veux' }))
    expect(api.addAsync).toHaveBeenCalledWith(expect.objectContaining({ title: 'Vagabond' }))
    expect(within(screen.getByRole('region', { name: 'D’autres idées' })).getByRole('button', { name: 'J’ai Pluto' })).toBeInTheDocument()
    expect(metadata.searchMetadata).not.toHaveBeenCalled()
  })

  it('keeps the place with a work of the installation when no idea came, without calling it "for you"', async () => {
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1)], jaquette: 'https://covers.example/b.jpg' })])
    open()
    await answer('Berserk')
    expect(screen.queryByText(/Pour toi/)).not.toBeInTheDocument()
  })

  it('filters by category and by tag, in the address', async () => {
    api.listTags.mockResolvedValue([tag('Seinen')])
    open()
    fireEvent.click(await screen.findByRole('button', { name: 'Manga' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Filtrer par tag' }))
    fireEvent.click(screen.getByRole('button', { name: 'Seinen' }))
    expect(address()).toBe(`/add?type=${MANGA.id}&tag=${tag('Seinen').id}`)
    await waitFor(() => expect(api.searchEntities).toHaveBeenLastCalledWith({ q: '', entityTypeId: MANGA.id, tagId: tag('Seinen').id }))
    fireEvent.click(screen.getByRole('button', { name: 'Seinen' }))
    expect(address()).toBe(`/add?type=${MANGA.id}`)
  })
})

describe('a word that asks a question', () => {
  it('answers "valeur" with the total, and "manques" with the next volumes', async () => {
    api.getCollectionValue.mockResolvedValue({ totalKnownValue: 120, pricedOwnershipCount: 10, totalActiveOwnershipCount: 10, byType: [], usedKnownValue: 0, usedPricedCount: 0 })
    open('/add?q=valeur')
    expect(await screen.findByRole('link', { name: /120.*en neuf/ })).toHaveAttribute('href', '/collection?chiffres=1')
    expect(api.listToBuy).not.toHaveBeenCalled()
  })

  it('says when the missing volumes cannot be read', async () => {
    api.listToBuy.mockRejectedValue(new Error('down'))
    open('/add?q=manques')
    expect(await screen.findByText('Indisponible pour le moment : tes manques')).toBeInTheDocument()
  })
})

describe('a visitor', () => {
  it('reads the catalogue alone: no state, no gesture, no source asked', async () => {
    auth.estInvite = true
    api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Berserk', typeId: MANGA.id })])
    open('/add?q=berserk')
    expect(within(await answer('Berserk')).getByRole('link', { name: 'Voir la fiche' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^(J’ai|Je )/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Ajouter autrement' })).not.toBeInTheDocument()
    expect(metadata.searchMetadata).not.toHaveBeenCalled()
    expect(api.listWorks).not.toHaveBeenCalled()
  })
})
