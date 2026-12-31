import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import { oeuvre, possession, tome, typeDeCollection } from '@/test/fixtures'
import { ToastProvider } from '@/common/components/Toast'
import { HomePage } from './HomePage'

const api = vi.hoisted(() => ({
  listWorks: vi.fn(),
  listAllExperiences: vi.fn(),
  listEntityTypes: vi.fn(),
  fetchRecommendations: vi.fn(),
  dismissIdea: vi.fn(),
  takeIdeaBack: vi.fn(),
  fetchCloseWorks: vi.fn(),
  listDismissedIdeas: vi.fn(),
  writePitches: vi.fn(),
  searchEntities: vi.fn(),
  quickAdd: vi.fn(),
  searchMetadata: vi.fn(),
  fetchFrenchTitle: vi.fn(),
  detailsOeuvre: vi.fn(),
  listAllOwnerships: vi.fn(),
  listOwnerships: vi.fn(),
  deleteOwnership: vi.fn(),
  importerDepuisLEtagere: vi.fn(),
  listWishlist: vi.fn(),
  addToWishlist: vi.fn(),
  removeFromWishlist: vi.fn(),
  listToBuy: vi.fn(),
}))
vi.mock('@/common/api/works', () => api)
vi.mock('@/common/api/experiences', () => api)
vi.mock('@/common/api/entityTypes', () => api)
vi.mock('@/common/api/home', () => api)
vi.mock('@/common/api/entities', () => api)
vi.mock('@/common/api/metadata', () => api)
vi.mock('@/common/api/ownerships', () => api)
vi.mock('@/common/api/shelfImport', () => api)
vi.mock('./sort/knownWorks.json', () => ({
  default: {
    MANGA: [
      { title: 'One Piece', cover: 'https://x/op.jpg', attributes: { malId: '13', mangaka: 'Eiichiro Oda', totalVolumes: 114 }, near: [] },
      { title: 'Naruto', cover: 'https://x/n.jpg', attributes: { malId: '11' }, near: [] },
    ],
    BOARD_GAME: [{ title: 'Azul', cover: 'https://x/a.jpg', attributes: {}, near: [] }],
  },
}))
vi.mock('@/common/api/wishlist', () => api)
vi.mock('@/common/api/purchases', () => api)
vi.mock('@/pages/to-buy/frise/ReminderButton', () => ({ ReminderButton: () => <button type="button">Me prévenir</button> }))
vi.mock('./DemandesAmis', () => ({ DemandesAmis: () => null }))
vi.mock('./FilAmis', () => ({ FilAmis: () => <section aria-label="Tes amis" /> }))
const account = vi.hoisted(() => ({ compte: {} as Record<string, unknown>, modifierCompte: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ estInvite: false, compte: account.compte }) }))
vi.mock('@/common/api/auth', () => account)
vi.mock('@/common/components/pleinCadre/usePleinCadre', () => ({ usePleinCadre: () => undefined }))

const MANGA = { ...typeDeCollection('MANGA', 'Manga'), allowedExperienceTypes: ['IN_PROGRESS', 'READ'], hasMetadataProvider: true }
const GAME = { ...typeDeCollection('BOARD_GAME', 'Jeu de société'), allowedExperienceTypes: ['PLAYED'], hasMetadataProvider: true }

const work = (title: string, type = MANGA, ownedCount = 1) => ({
  entityId: `id-${title}`,
  entityTypeId: type.id,
  title,
  coverImageUrl: null,
  ownedCount,
  totalCount: null,
  lastMovedAt: '2026-01-01T10:00:00Z',
})
const idea = (title: string, why: string, type = MANGA, attributes = {}) => ({ title, why, imageUrl: 'https://x/c.jpg', entityTypeId: type.id, attributes })
const EXPERT = [work('Berserk'), work('Monster'), work('Catan', GAME)]

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  account.compte = { id: 'camille', invite: false }
  window.scrollTo = vi.fn() as never
  api.listEntityTypes.mockResolvedValue([MANGA, GAME])
  api.listWorks.mockResolvedValue(EXPERT)
  api.listAllExperiences.mockResolvedValue([
    { id: 'e', entityId: 'id-Berserk', variantId: null, experienceType: 'IN_PROGRESS', occurredAt: '2026-12-01', rating: 9, comment: null, shared: false },
  ])
  api.fetchRecommendations.mockResolvedValue({
    items: [
      idea('Vagabond', 'Conseillé par les lecteurs de Berserk', MANGA, { mangaka: 'Takehiko Inoue', totalVolumes: 37, malId: '656' }),
      idea('Azul', 'Proche de Catan', GAME),
      idea('Pluto', 'Conseillé par les lecteurs de Monster'),
    ],
    ai: true,
    note: null,
  })
  api.listWishlist.mockResolvedValue([])
  api.listToBuy.mockResolvedValue([])
  api.searchEntities.mockResolvedValue([])
  api.listAllOwnerships.mockResolvedValue([])
  api.searchMetadata.mockResolvedValue([])
  api.dismissIdea.mockResolvedValue(undefined)
  api.writePitches.mockResolvedValue([])
  api.fetchCloseWorks.mockResolvedValue([])
  api.listDismissedIdeas.mockResolvedValue([])
  api.takeIdeaBack.mockResolvedValue(undefined)
  api.removeFromWishlist.mockResolvedValue(undefined)
  api.deleteOwnership.mockResolvedValue(undefined)
})

function open(address = '/') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastProvider>
        <MemoryRouter initialEntries={[address]}>
          <HomePage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  )
}
const featured = () => screen.findByRole('region', { name: 'Pour toi' })

it('puts one idea large, with its author, its reason and my rating of the work it comes from', async () => {
  open()
  const large = await featured()
  expect(within(large).getByRole('heading', { name: 'Vagabond' })).toBeInTheDocument()
  expect(within(large).getByText('Manga · Takehiko Inoue')).toBeInTheDocument()
  expect(within(large).getByText('Parce que tu as aimé').parentElement).toHaveTextContent(/Berserk$/)
  expect(within(large).getByRole('link', { name: 'Berserk, 9 sur 10' })).toHaveAttribute('href', '/entity/id-Berserk')
})

it('never mixes the ideas, what is mine, and what is of my friends', async () => {
  open()
  await featured()
  expect(screen.getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['Ton accueil', 'Pour toi', 'Aussi pour toi', 'En cours', 'Tes amis'])
})

it('shows large the idea chosen in the row, and moves the focus to it', async () => {
  open()
  await featured()
  fireEvent.click(screen.getByRole('button', { name: /Pluto/ }))
  const title = within(await featured()).getByRole('heading', { name: 'Pluto' })
  await waitFor(() => expect(title).toHaveFocus())
})

it('keeps one category when asked', async () => {
  open()
  await featured()
  fireEvent.click(screen.getByRole('button', { name: 'Jeu de société' }))
  const large = within(await featured())
  expect(large.getByRole('heading', { name: 'Azul' })).toBeInTheDocument()
  // Catan has no rating: the page does not say one liked it.
  expect(large.getByText('Parce que tu as')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Pluto/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'En cours' })).not.toBeInTheDocument()
})

it('shows what is mine in a category that has no idea', async () => {
  api.fetchRecommendations.mockResolvedValue({ items: [idea('Vagabond', 'Conseillé par les lecteurs de Berserk')], ai: true, note: null })
  open()
  await featured()
  fireEvent.click(screen.getByRole('button', { name: 'Jeu de société' }))
  expect(within(screen.getByRole('region', { name: 'Ta collection' })).getByRole('link', { name: /Catan/ })).toBeInTheDocument()
})

it('says what the idea is about, and asks the texts of the next ones with it', async () => {
  api.writePitches.mockResolvedValue([
    { summary: 'Un sabreur cherche sa voie.', genre: 'Action, drame', mode: null },
    { summary: 'Des mosaïques à poser.', genre: 'Placement', mode: '2 à 4 joueurs' },
    null,
  ])
  open()
  const large = within(await featured())
  expect(await large.findByText('Un sabreur cherche sa voie.')).toBeInTheDocument()
  expect(within(large.getByRole('list', { name: 'En bref' })).getAllByRole('listitem').map((f) => f.textContent)).toEqual(['Action, drame', '37 tomes'])

  fireEvent.click(large.getByRole('button', { name: 'Pas pour moi' }))
  expect(await screen.findByText('Des mosaïques à poser.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Pas pour moi' }))
  expect(await screen.findByRole('heading', { name: 'Pluto' })).toBeInTheDocument()
  expect(api.writePitches).toHaveBeenCalledTimes(1)
})

it('"Pas pour moi" goes to the next idea', async () => {
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Pas pour moi' }))
  expect(await screen.findByRole('heading', { name: 'Azul' })).toBeInTheDocument()
  expect(api.dismissIdea).toHaveBeenCalledWith('Vagabond')
})

it('"Je le veux" wishes the first volume of a series, and a game as a whole', async () => {
  api.addToWishlist.mockResolvedValue({ id: 'w', entityId: 'v', variantId: 'v1' })
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Je le veux' }))
  await waitFor(() => expect(api.addToWishlist).toHaveBeenCalledWith(expect.objectContaining({ title: 'Vagabond', entityTypeId: MANGA.id, volumeNumber: 1 })))

  fireEvent.click(screen.getByRole('button', { name: 'Jeu de société' }))
  const button = within(await featured()).getByRole('button', { name: 'Je le veux' })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  await waitFor(() => expect(api.addToWishlist).toHaveBeenCalledTimes(2))
  expect(api.addToWishlist.mock.lastCall![0]).not.toHaveProperty('volumeNumber')
})

it('"Je l’ai" registers the volumes without asking for a rating, and "Annuler" takes all of them back', async () => {
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'v' }], added: 3, alreadyOwned: 0, seriesCreated: 1 })
  api.listOwnerships.mockResolvedValue([1, 2, 3].map((n) => possession({ entityId: 'v', variantId: `v${n}` })))
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Je l’ai' }))
  const bar = within(screen.getByRole('dialog', { name: 'Vagabond' }))
  expect(bar.getByRole('button', { name: 'Tous, 37' })).toBeInTheDocument()
  fireEvent.click(bar.getByRole('button', { name: 'Un tome de plus' }))
  fireEvent.click(bar.getByRole('button', { name: 'Un tome de plus' }))
  expect(bar.getByLabelText('Tomes 1 à')).toHaveValue('3')
  expect(bar.queryByRole('group', { name: 'Ma note sur 10' })).not.toBeInTheDocument()
  expect(api.importerDepuisLEtagere).not.toHaveBeenCalled()
  fireEvent.click(bar.getByRole('button', { name: 'Ajouter' }))

  expect(await screen.findByText('Vagabond ajouté')).toBeInTheDocument()
  const items = api.importerDepuisLEtagere.mock.lastCall![0]
  expect(items.map((i: { volumeNumber: number }) => i.volumeNumber)).toEqual([1, 2, 3])
  expect(items[0]).toMatchObject({ seriesTitle: 'Vagabond', attributes: { malId: '656' }, coverImageUrl: 'https://x/c.jpg' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  await waitFor(() => expect(api.deleteOwnership.mock.calls.flat()).toEqual(['possession-v1', 'possession-v2', 'possession-v3']))
})

it('offers no "Annuler" when other copies of the work are there, and never removes them', async () => {
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'v' }], added: 1, alreadyOwned: 0, seriesCreated: 0 })
  api.listOwnerships.mockResolvedValue([1, 9].map((n) => possession({ entityId: 'v', variantId: `v${n}` })))
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Je l’ai' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(await screen.findByText('Vagabond ajouté')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument()
})

it('keeps the bar and what was chosen when the server refuses', async () => {
  api.importerDepuisLEtagere.mockRejectedValue(new Error('hors ligne'))
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Je l’ai' }))
  fireEvent.click(screen.getByRole('button', { name: 'Un tome de plus' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Vagabond n’a pas été ajouté : hors ligne')
  expect(screen.getByLabelText('Tomes 1 à')).toHaveValue('2')
})

it('says why there is no idea, and keeps my collection', async () => {
  api.fetchRecommendations.mockResolvedValue({ items: [], ai: false, note: 'L’IA ne répond pas.' })
  open()
  expect(await screen.findByText(/L’IA ne répond pas\./)).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Aussi pour toi' })).not.toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Ta collection' })).toBeInTheDocument()
})

it('folds a part, and finds it folded at the next visit', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'En cours' }))
  expect(screen.getByRole('button', { name: 'En cours' })).toHaveAttribute('aria-expanded', 'false')
  expect(JSON.parse(localStorage.getItem('iozycore.accueil.plis')!)).toEqual(['En cours'])
})

// ------------------------------------------ A new account

it('asks a new account what it has, among what the installation knows', async () => {
  api.listWorks.mockResolvedValue([])
  api.searchEntities.mockResolvedValue([{ ...oeuvre({ titre: 'Frieren', typeId: MANGA.id, tomes: [tome(1, { edition: 'Ki-oon' })] }), attributes: { totalVolumes: 4 } }, oeuvre({ titre: 'Azul', typeId: GAME.id })])
  api.quickAdd.mockResolvedValue({ entityId: 'azul', variantId: null, ownershipId: 'o', wishRemoved: false })
  open()
  expect(await screen.findByRole('heading', { name: 'Qu’est-ce que tu as chez toi ?' })).toBeInTheDocument()
  expect(api.fetchRecommendations).not.toHaveBeenCalled()
  expect(screen.getAllByRole('link', { name: /Photographier/ }).map((a) => a.getAttribute('href'))).toEqual(['/import-photo'])

  fireEvent.click(await screen.findByRole('button', { name: 'Frieren' }))
  expect(within(screen.getByRole('dialog', { name: 'Frieren' })).getByRole('button', { name: 'Tous, 4' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Azul' }))
  const bar = within(screen.getByRole('dialog', { name: 'Azul' }))
  expect(bar.queryByLabelText('Tomes 1 à')).not.toBeInTheDocument()
  fireEvent.click(bar.getByRole('button', { name: 'Ajouter' }))
  await waitFor(() => expect(api.quickAdd).toHaveBeenCalledWith(expect.objectContaining({ title: 'Azul', entityTypeId: GAME.id })))
})

it('finds a title at the sources too, once, and leads elsewhere when nobody knows it', async () => {
  api.listWorks.mockResolvedValue([])
  api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Azul', typeId: GAME.id })])
  api.searchMetadata.mockImplementation((typeId: string, q: string) =>
    Promise.resolve(typeId === GAME.id && q === 'azul' ? ['Azul', 'Azul Mini'].map((title) => ({ source: 'BGG', externalId: title, title, imageUrl: null, attributes: { bggId: title } })) : []),
  )
  open()
  const search = await screen.findByLabelText('Chercher ce que tu as')
  fireEvent.change(search, { target: { value: 'azul' } })
  expect(await screen.findByRole('button', { name: /Azul Mini/ })).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /^Azul/ })).toHaveLength(2)

  fireEvent.change(search, { target: { value: 'zzzz' } })
  expect(await screen.findByRole('link', { name: 'Ajouter à la main' })).toHaveAttribute('href', '/add?q=zzzz')
})

it('shows the French title of a manga found at a source', async () => {
  api.listWorks.mockResolvedValue([])
  api.searchMetadata.mockImplementation((typeId: string) =>
    Promise.resolve(typeId === MANGA.id ? [{ source: 'ANILIST', externalId: '1', title: 'Sousou no Frieren', imageUrl: null, attributes: { malId: '126287' } }] : []),
  )
  api.fetchFrenchTitle.mockResolvedValue('Frieren')
  open()
  fireEvent.change(await screen.findByLabelText('Chercher ce que tu as'), { target: { value: 'frieren' } })
  expect(await screen.findByRole('button', { name: /^Frieren/ })).toBeInTheDocument()
})

it('gives ideas from the first work, each one a click away from being registered', async () => {
  api.listWorks.mockResolvedValue([work('Berserk')])
  open()
  expect(await screen.findByRole('heading', { name: 'Et quoi d’autre ?' })).toBeInTheDocument()
  const row = await screen.findByRole('region', { name: 'Tu as mis 9 à Berserk' })
  fireEvent.click(within(row).getByRole('button', { name: /Vagabond/ }))
  expect(screen.getByRole('dialog', { name: 'Vagabond' })).toBeInTheDocument()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('gives the focus back to the cover last chosen, and keeps the same title in two categories apart', async () => {
  api.listWorks.mockResolvedValue([work('Naruto')])
  api.fetchRecommendations.mockResolvedValue({ items: [], ai: true, note: null })
  api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Naruto', typeId: GAME.id }), oeuvre({ titre: 'Azul', typeId: GAME.id })])
  open()
  fireEvent.change(await screen.findByLabelText('Chercher ce que tu as'), { target: { value: 'naruto' } })
  const game = await screen.findByRole('button', { name: /^Naruto/ })
  game.focus()
  fireEvent.click(game)
  expect(screen.getByRole('dialog', { name: 'Naruto' })).toHaveFocus()
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
  expect(game).toHaveFocus()
})

it('says the volumes are added even when they cannot be read back, without "Annuler"', async () => {
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'v' }], added: 1, alreadyOwned: 0, seriesCreated: 1 })
  api.listOwnerships.mockRejectedValue(new Error('hors ligne'))
  open()
  fireEvent.click(within(await featured()).getByRole('button', { name: 'Je l’ai' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(await screen.findByText('Vagabond ajouté')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument()
})

it('moves the focus to the full page when the third work arrives', async () => {
  api.listWorks.mockResolvedValue(EXPERT.slice(0, 2))
  api.searchEntities.mockResolvedValue([oeuvre({ titre: 'Azul', typeId: GAME.id })])
  api.quickAdd.mockImplementation(async () => {
    api.listWorks.mockResolvedValue([...EXPERT.slice(0, 2), work('Azul', GAME)])
    return { entityId: 'azul', variantId: null, ownershipId: 'o', wishRemoved: false }
  })
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Azul' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  const title = within(await featured()).getByRole('heading')
  await waitFor(() => expect(title).toHaveFocus())
})

it('first asks a new account what it collects, then shows its best known works to sort', async () => {
  account.compte = { id: 'camille', invite: false, preferences: { collections: null } }
  account.modifierCompte.mockResolvedValue({})
  api.listWorks.mockResolvedValue([])
  open()
  const list = within(await screen.findByRole('list', { name: 'Collections' }))
  expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled()
  fireEvent.click(list.getByRole('button', { name: 'Jeu de société' }))
  fireEvent.click(list.getByRole('button', { name: 'Manga' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))

  // In the order of the installation, not of the clicks.
  expect(await screen.findByRole('heading', { level: 1, name: 'One Piece' })).toBeInTheDocument()
  expect(account.modifierCompte).toHaveBeenCalledWith({ preferences: { collections: ['MANGA', 'BOARD_GAME'], sorting: true } })
  expect(screen.getByText('Eiichiro Oda')).toBeInTheDocument()
})

it('keeps the question when the choice could not be saved', async () => {
  account.compte = { id: 'camille', invite: false, preferences: { collections: null } }
  account.modifierCompte.mockRejectedValue(new Error('hors ligne'))
  api.listWorks.mockResolvedValue([])
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Passer' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Ton choix n’a pas été enregistré : hors ligne')
  expect(screen.getByRole('heading', { name: 'Qu’est-ce que tu collectionnes ?' })).toBeInTheDocument()
})

const sorted = (title: string) => screen.findByRole('heading', { level: 1, name: title })
function openSort() {
  account.compte = { id: 'camille', invite: false, preferences: { collections: ['MANGA', 'BOARD_GAME'] } }
  api.listWorks.mockResolvedValue([])
  open('/?etape=tri')
}

it('writes each answer behind the cards, then asks the volumes once', async () => {
  api.addToWishlist.mockResolvedValue({ id: 'wish', entityId: 'azul' })
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'op' }], added: 1, alreadyOwned: 0, seriesCreated: 1 })
  api.listOwnerships.mockResolvedValue([possession({ entityId: 'op', variantId: 'v1' })])
  openSort()
  await sorted('One Piece')
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  await sorted('Azul')
  fireEvent.click(screen.getByRole('button', { name: 'Je le veux' }))
  await sorted('Naruto')
  expect(screen.getByRole('region', { name: 'Chez toi' })).toHaveTextContent('Chez toi 1')
  expect(screen.getByRole('region', { name: 'Envies' })).toHaveTextContent('Envies 1')
  await waitFor(() => expect(api.addToWishlist).toHaveBeenCalledWith(expect.objectContaining({ title: 'Azul', entityTypeId: GAME.id })))
  expect(api.fetchCloseWorks).toHaveBeenCalledWith({ entityTypeId: MANGA.id, title: 'One Piece', sourceIds: { malId: '13' } })

  // The last card: the pile ends by itself.
  api.listWorks.mockResolvedValue([work('One Piece')])
  fireEvent.click(screen.getByRole('button', { name: 'Pas pour moi' }))
  expect(await sorted('Combien de tomes ?')).toHaveFocus()
  expect(screen.getByLabelText('Tomes de One Piece')).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Tous, 114' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
  expect(await sorted('1 œuvre chez toi')).toBeInTheDocument()
  expect(api.dismissIdea).toHaveBeenCalledWith('Naruto')
  expect(api.importerDepuisLEtagere.mock.calls.map(([items]) => items.length)).toEqual([1, 114])
})

it('takes the last answer back for real, and any cover of the shelf', async () => {
  api.addToWishlist.mockResolvedValue({ id: 'wish', entityId: 'x' })
  openSort()
  await sorted('One Piece')
  expect(screen.getByRole('button', { name: 'Revenir en arrière' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Je le veux' }))
  await sorted('Azul')
  fireEvent.click(screen.getByRole('button', { name: 'Pas pour moi' }))
  await sorted('Naruto')
  fireEvent.keyDown(window, { key: 'Backspace' })
  await sorted('Azul')
  await waitFor(() => expect(api.takeIdeaBack).toHaveBeenCalledWith('Azul'))
  fireEvent.click(screen.getByRole('button', { name: 'Revoir One Piece' }))
  await sorted('One Piece')
  await waitFor(() => expect(api.removeFromWishlist).toHaveBeenCalledWith('wish'))
})

it('gives a card back when its answer was refused, and says why', async () => {
  api.dismissIdea.mockRejectedValue(new Error('hors ligne'))
  openSort()
  await sorted('One Piece')
  fireEvent.click(screen.getByRole('button', { name: 'Pas pour moi' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('One Piece n’a pas été enregistré : hors ligne')
  expect(await sorted('One Piece')).toBeInTheDocument()
})

it('never shows again what is wanted or refused', async () => {
  const azul = oeuvre({ titre: 'Azul', typeId: GAME.id, jaquette: 'https://x/a.jpg' })
  api.searchEntities.mockResolvedValue([azul])
  api.listWishlist.mockResolvedValue([{ id: 'w', entityId: azul.id, addedAt: '2026-12-01' }])
  api.listDismissedIdeas.mockResolvedValue(['ONE PIECE'])
  openSort()
  await sorted('Naruto')
  expect(document.querySelectorAll('[data-plein-ecran] [aria-hidden] [data-face]')).toHaveLength(1)
  expect(screen.getByRole('region', { name: 'Envies' })).toHaveTextContent('Envies 1')
})

it('adds to the pile what the sources find close to a kept work', async () => {
  api.addToWishlist.mockResolvedValue({ id: 'wish', entityId: 'x' })
  api.fetchCloseWorks.mockResolvedValueOnce([{ title: 'Boruto', imageUrl: 'https://x/b.jpg', attributes: { malId: '99' } }])
  openSort()
  await sorted('One Piece')
  fireEvent.click(screen.getByRole('button', { name: 'Je le veux' }))
  await waitFor(() => expect(document.querySelectorAll('[data-plein-ecran] [aria-hidden] [data-face]')).toHaveLength(3))
  for (const title of ['Azul', 'Naruto']) {
    await sorted(title)
    fireEvent.click(screen.getByRole('button', { name: 'Pas pour moi' }))
  }
  expect(await sorted('Boruto')).toBeInTheDocument()
})

it('opens the sort again after a break, and asks the volumes of what was kept before it', async () => {
  account.compte = { id: 'camille', invite: false, preferences: { collections: ['MANGA', 'BOARD_GAME'], sorting: true } }
  account.modifierCompte.mockResolvedValue({})
  const onePiece = { ...oeuvre({ titre: 'One Piece', typeId: MANGA.id, jaquette: 'https://x/op.jpg' }), id: 'id-One Piece' }
  const monster = { ...oeuvre({ titre: 'Monster', typeId: MANGA.id, jaquette: 'https://x/m.jpg' }), id: 'id-Monster' }
  api.searchEntities.mockResolvedValue([onePiece, monster])
  // Monster already has its volumes, and a game has none.
  api.listWorks.mockResolvedValue([work('One Piece'), work('Monster', MANGA, 18), work('Catan', GAME)])
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'id-One Piece' }], added: 4, alreadyOwned: 1, seriesCreated: 0 })
  api.listOwnerships.mockResolvedValue([])
  open('/')
  await sorted('Azul')
  expect(screen.getByRole('region', { name: 'Chez toi' })).toHaveTextContent('Chez toi 3')
  fireEvent.click(screen.getByRole('button', { name: 'Terminer' }))
  await sorted('Combien de tomes ?')
  expect(screen.getAllByLabelText(/^Tomes de /)).toHaveLength(1)
  expect(account.modifierCompte).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Tomes de One Piece'), { target: { value: '5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Continuer' }))
  expect(await sorted('3 œuvres chez toi')).toBeInTheDocument()
  expect(api.importerDepuisLEtagere.mock.calls[0][0]).toHaveLength(5)
  expect(account.modifierCompte).toHaveBeenCalledWith({ preferences: { sorting: false } })
})

it('counts once what was just kept, even when the collection is read again', async () => {
  api.addToWishlist.mockResolvedValue({ id: 'wish', entityId: 'x' })
  api.importerDepuisLEtagere.mockResolvedValue({ items: [{ entityId: 'op' }], added: 1, alreadyOwned: 0, seriesCreated: 1 })
  api.listOwnerships.mockResolvedValue([])
  openSort()
  await sorted('One Piece')
  fireEvent.click(screen.getByRole('button', { name: 'Je l’ai' }))
  await sorted('Azul')
  api.listWorks.mockResolvedValue([work('One Piece')])
  fireEvent(window, new Event('visibilitychange'))
  await waitFor(() => expect(api.listWorks).toHaveBeenCalledTimes(2))
  await waitFor(() => expect(screen.getByRole('region', { name: 'Chez toi' })).toHaveTextContent('Chez toi 1'))
  await new Promise((done) => setTimeout(done, 50))
  expect(screen.getByRole('region', { name: 'Chez toi' })).toHaveTextContent('Chez toi 1')
})

const line = (title: string, kind: string, elements: { number: number; releaseDate?: string }[]) => ({
  entityId: `id-${title}`,
  entityTypeId: MANGA.id,
  title,
  coverImageUrl: 'https://x/c.jpg',
  kind,
  collectorStatus: 'ONGOING',
  releaseDate: elements[0].releaseDate ?? null,
  releasePrecision: null,
  elements: elements.map((e) => ({ key: `${e.number}`, label: `Tome ${e.number}`, number: e.number, coverImageUrl: null, state: 'MISSING', releaseDate: e.releaseDate ?? null })),
})

it('ends the arrival on what the application makes of the works just added', async () => {
  account.compte = { id: 'camille', invite: false, preferences: { collections: ['MANGA'] } }
  api.listToBuy.mockResolvedValue([
    line('Berserk', 'COMPLETE', [{ number: 2 }, { number: 3 }]),
    line('Monster', 'UPCOMING', [{ number: 9, releaseDate: '2999-05-04' }]),
    line('Dandadan', 'UPCOMING', [{ number: 20, releaseDate: '2999-03-01' }]),
  ])
  open('/?etape=fin')

  expect(await screen.findByRole('heading', { level: 1, name: '3 œuvres chez toi' })).toBeInTheDocument()
  const cards = within(screen.getByRole('group', { name: 'Et maintenant' }))
  expect((await cards.findByRole('link', { name: 'Mes manques' })).closest('section')).toHaveTextContent(/Mes manques.*Berserk23/)
  expect(cards.getByRole('link', { name: 'Prochaine sortie' }).closest('section')).toHaveTextContent('Dandadan · Tome 20 1 mars 2999')
  expect(cards.getByRole('link', { name: 'Pour toi' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Entrer' })).toHaveAttribute('href', '/')
})

it('keeps out of the end of the arrival what it has nothing to show for', async () => {
  account.compte = { id: 'camille', invite: false, preferences: { collections: ['BOARD_GAME'] } }
  api.fetchRecommendations.mockResolvedValue({ items: [], ai: false, note: null })
  open('/?etape=fin')

  const cards = within(await screen.findByRole('group', { name: 'Et maintenant' }))
  await waitFor(() => expect(cards.getAllByRole('link').map((link) => link.textContent)).toEqual(['Analyser une annonce', 'Mon profil et mes amis']))
})
