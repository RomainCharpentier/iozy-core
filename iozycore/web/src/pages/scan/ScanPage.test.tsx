/**
 * <b>A scanned volume joins its series.</b>
 *
 * <p>An ISBN names one volume: "One Piece - Édition originale Tome 01". This
 * text used to be the title of the work, so each scanned volume created its
 * own series, with the collection label ("Shônen Manga") as edition. The
 * backend now gives the series as the title and the volume apart; the scan
 * must add THAT volume to THAT series.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ScanPage } from './ScanPage'
import { edition, typeDeCollection } from '@/test/fixtures'
import { ApiError } from '@/common/api/client'

const metadata = vi.hoisted(() => ({ lookupBarcode: vi.fn(), learnBarcode: vi.fn() }))
vi.mock('@/common/api/metadata', () => metadata)

const api = vi.hoisted(() => ({ quickAdd: vi.fn(), getEntity: vi.fn(), searchEntities: vi.fn(), listEntityTypes: vi.fn() }))
vi.mock('@/common/api/entities', () => ({ quickAdd: api.quickAdd, getEntity: api.getEntity, searchEntities: api.searchEntities }))
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: api.listEntityTypes }))
const oeuvres = vi.hoisted(() => ({ fetchWork: vi.fn() }))
vi.mock('@/common/api/works', () => oeuvres)
const insights = vi.hoisted(() => ({ getEntityProgress: vi.fn() }))
vi.mock('@/common/api/insights', () => insights)
vi.mock('@/common/hooks/useWishlist', () => ({
  useWishlist: () => ({ entries: [], variantsVoulus: new Set(), isLoading: false, entryFor: () => undefined }),
}))

const MANGA = { ...typeDeCollection('MANGA', 'Manga'), hasMetadataProvider: true }

/** Types another code in the search field, from the same page. */
function TypeElsewhere() {
  const navigate = useNavigate()
  return <button onClick={() => navigate('/scan?code=9782505000006')}>Autre code</button>
}

function rendre(address = '/scan') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <ScanPage />
        <TypeElsewhere />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function scanned() {
  rendre()
  await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '9782723488525')
  await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  api.listEntityTypes.mockResolvedValue([MANGA])
  api.searchEntities.mockResolvedValue([])
  insights.getEntityProgress.mockResolvedValue({ editions: [] })
  api.quickAdd.mockResolvedValue({ matchedExistingVariant: false })
  metadata.lookupBarcode.mockResolvedValue({
    source: 'OPEN_LIBRARY',
    externalId: '9782723488525',
    title: 'One Piece',
    imageUrl: null,
    attributes: { publisher: 'GLENAT' },
    volume: { sourceTitle: 'One Piece - Édition originale Tome 01', number: 1, edition: 'Édition originale' },
  })
})

describe('a code typed elsewhere', () => {
  it('is looked up on arrival, once', async () => {
    rendre('/scan?code=9782723488525')

    expect(await screen.findByText('Tome 1 · Édition originale')).toBeInTheDocument()
    expect(metadata.lookupBarcode).toHaveBeenCalledTimes(1)
    expect(metadata.lookupBarcode).toHaveBeenCalledWith(MANGA.id, '9782723488525', true)
  })

  it('waits for the lookup that is running, then has the last word', async () => {
    const [first, second] = ['Monster', 'Pluto'].map((title) => ({ source: 'OPEN_LIBRARY', externalId: title, title, imageUrl: null, attributes: {} }))
    let answer: (found: typeof first) => void = () => {}
    metadata.lookupBarcode.mockReturnValueOnce(new Promise((resolve) => (answer = resolve))).mockResolvedValue(second)
    rendre('/scan?code=9782723488525')
    await waitFor(() => expect(metadata.lookupBarcode).toHaveBeenCalledTimes(1))

    await userEvent.click(screen.getByRole('button', { name: 'Autre code' }))
    expect(metadata.lookupBarcode).toHaveBeenCalledTimes(1)
    answer(first)

    expect(await screen.findByRole('dialog', { name: 'Pluto' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Monster' })).not.toBeInTheDocument()
    expect(metadata.lookupBarcode).toHaveBeenCalledTimes(2)
  })

  it('is read as its EAN-13 when it is an old ISBN, the only form the installation can learn', async () => {
    rendre('/scan?code=2723488527')
    await waitFor(() => expect(metadata.lookupBarcode).toHaveBeenCalledWith(MANGA.id, '9782723488525', true))
  })
})

describe('a code that is not a book', () => {
  const GAME = { ...typeDeCollection('VIDEO_GAME', 'Jeux vidéo'), hasMetadataProvider: true }
  const BOARD = { ...typeDeCollection('BOARD_GAME', 'Jeux de société'), hasMetadataProvider: true }
  const FILMS = { ...typeDeCollection('FILM', 'Films'), hasMetadataProvider: true }

  it('is asked to each other category until one knows it, and is added there', async () => {
    api.listEntityTypes.mockResolvedValue([FILMS, MANGA, GAME, BOARD])
    metadata.lookupBarcode.mockImplementation((typeId: string) =>
      Promise.resolve(typeId === BOARD.id ? { source: 'BGG', externalId: '13', title: 'Catan', imageUrl: null, attributes: { bggId: '13' } } : null),
    )
    rendre('/scan?code=4002051693602')

    expect(await screen.findByRole('dialog', { name: 'Catan' })).toBeInTheDocument()
    expect(metadata.lookupBarcode.mock.calls.map(([typeId]) => typeId)).toEqual([GAME.id, BOARD.id])
  })
})

describe('a book', () => {
  const COMIC = { ...typeDeCollection('COMIC', 'BD'), hasMetadataProvider: true }

  it('is asked to the comics first, then to the mangas', async () => {
    api.listEntityTypes.mockResolvedValue([MANGA, COMIC])
    metadata.lookupBarcode.mockResolvedValue(null)
    rendre('/scan?code=9782723488525')
    await waitFor(() => expect(metadata.lookupBarcode.mock.calls.map(([typeId]) => typeId)).toEqual([COMIC.id, MANGA.id]))
  })

  it('adds an album without an edition: its publisher is not one', async () => {
    api.listEntityTypes.mockResolvedValue([MANGA, COMIC])
    metadata.lookupBarcode.mockResolvedValue({
      source: 'BNF',
      externalId: 'cb34307115f',
      title: 'Thorgal',
      imageUrl: null,
      attributes: { bnfId: 'cb34307115f', publisher: 'Le Lombard' },
      volume: { sourceTitle: 'Aniel', number: 36, edition: null },
    })
    rendre('/scan?code=9782803673889')
    await userEvent.click(await screen.findByRole('button', { name: 'Je l’achète' }))
    expect(api.quickAdd.mock.calls[0][0]).toMatchObject({ entityTypeId: COMIC.id, title: 'Thorgal', volumeNumber: 36, edition: undefined })
  })
})

describe('a scanned volume', () => {
  it('is added as its volume of its series, in the edition its title names', async () => {
    rendre()
    await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '9782723488525')
    await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))

    expect(await screen.findByText('Tome 1 · Édition originale')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Je l’achète' }))

    expect(api.quickAdd).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'One Piece', volumeNumber: 1, edition: 'Édition originale' }),
    )
  })
})

describe('a scanned volume of a known work', () => {
  it('joins the work the menu shows, whatever the sign in its title', async () => {
    metadata.lookupBarcode.mockResolvedValue({
      source: 'GOOGLE_BOOKS', externalId: 'x', title: 'Hunter x Hunter', imageUrl: null, attributes: {}, volume: { number: 1, edition: null },
    })
    api.searchEntities.mockResolvedValue([{ id: 'hxh', title: 'Hunter × Hunter' }])
    oeuvres.fetchWork.mockResolvedValue({ entityId: 'hxh', elements: [] })
    await scanned()
    await userEvent.click(await screen.findByRole('button', { name: 'Je l’achète' }))

    expect(api.quickAdd).toHaveBeenCalledWith(expect.objectContaining({ title: 'Hunter × Hunter', volumeNumber: 1 }))
  })
})

describe('a scan in a shop', () => {
  it('says first where the volume stands: not here when IozyCore does not know the work', async () => {
    rendre()
    await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '9782723488525')
    await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))

    expect(await screen.findByText('Pas chez toi')).toBeInTheDocument()
    expect(oeuvres.fetchWork).not.toHaveBeenCalled()
  })

  it('reads the volume in its work: owned, or in the list', async () => {
    api.searchEntities.mockResolvedValue([{ id: 'op', title: 'One Piece' }])
    oeuvres.fetchWork.mockResolvedValue({
      elements: [{ key: 'volume-1', number: 1, state: 'OWNED', countedAsMissing: false }],
    })
    rendre()
    await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '9782723488525')
    await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))

    expect(await screen.findByText('À toi')).toBeInTheDocument()
    expect(oeuvres.fetchWork).toHaveBeenCalledWith('op')
  })

  it('reads the scanned edition, not the one the page counts', async () => {
    api.searchEntities.mockResolvedValue([{ id: 'op', title: 'One Piece', variants: [{ id: 'v2', label: 'Tome 2', attributes: { volumeNumber: 2, edition: 'Glénat' } }] }])
    oeuvres.fetchWork.mockResolvedValue({
      elements: [
        { key: 'volume-1', number: 1, state: 'MISSING', countedAsMissing: true, variantId: null },
        { key: 'volume-2', number: 2, state: 'OWNED', countedAsMissing: false, variantId: 'v2' },
      ],
    })
    insights.getEntityProgress.mockResolvedValue({ editions: [edition({ nom: 'Édition originale', possedes: [1], total: null })] })
    await scanned()

    expect(await screen.findByText('À toi')).toBeInTheDocument()
  })

  it('takes the work of that title, not another one that starts the same', async () => {
    api.searchEntities.mockResolvedValue([{ id: 'party', title: 'One Piece Party' }, { id: 'op', title: 'One Piece' }])
    oeuvres.fetchWork.mockResolvedValue({ elements: [{ key: 'volume-1', number: 1, state: 'OWNED', countedAsMissing: false }] })
    await scanned()

    expect(await screen.findByText('À toi')).toBeInTheDocument()
    expect(oeuvres.fetchWork).toHaveBeenCalledWith('op')
  })

  it.each([
    ['Citrus +', 'Citrus'],
    ['Gantz', 'Gantz:G'],
    ['進撃の巨人', '進撃の巨人外伝'],
  ])('does not take "%s" for "%s"', async (scannedTitle, known) => {
    metadata.lookupBarcode.mockResolvedValue({ source: 'OPEN_LIBRARY', externalId: '1', title: scannedTitle, imageUrl: null, attributes: {}, volume: { sourceTitle: '', number: 1, edition: null } })
    api.searchEntities.mockResolvedValue([{ id: 'other', title: known }])
    await scanned()

    expect(await screen.findByRole('button', { name: 'Je l’achète' })).toBeInTheDocument()
    expect(oeuvres.fetchWork).not.toHaveBeenCalled()
  })

  it.each([
    ['Hunter x Hunter', 'Hunter × Hunter', 'À toi'],
    ['Spy x Family', 'SPY×FAMILY', 'À toi'],
    ['SpyxFamily', 'Spy × Family', 'À toi'],
    ['Frieren : Sousou no Frieren', 'Frieren', null],
    ['Hunter Killer', 'Hunter × Hunter', 'Pas chez toi'],
  ])('looks again by the first letters when the whole title finds nothing: %s, %s', async (scannedTitle, known, says) => {
    metadata.lookupBarcode.mockResolvedValue({ source: 'OPEN_LIBRARY', externalId: '1', title: scannedTitle, imageUrl: null, attributes: {}, volume: { sourceTitle: '', number: 1, edition: null } })
    api.searchEntities.mockImplementation(async ({ q }: { q: string }) => (q === scannedTitle ? [] : [{ id: 'w', title: known }]))
    oeuvres.fetchWork.mockResolvedValue({ elements: [{ key: 'volume-1', number: 1, state: 'OWNED', countedAsMissing: false }] })
    await scanned()

    expect(await screen.findByRole('button', { name: 'Je l’achète' })).toBeInTheDocument()
    if (says) expect(await screen.findByText(says)).toBeInTheDocument()
    else expect(screen.queryByText('Pas chez toi')).not.toBeInTheDocument()
  })

  it.each([
    ['only close titles are known', () => api.searchEntities.mockResolvedValue([{ id: 'party', title: 'One Piece Party' }])],
    ['the search fails', () => api.searchEntities.mockRejectedValue(new ApiError(500, 'Panne'))],
  ])('never says "Pas chez toi" when %s', async (_case, given) => {
    given()
    await scanned()

    expect(await screen.findByRole('button', { name: 'Je l’achète' })).toBeInTheDocument()
    expect(screen.queryByText('Pas chez toi')).not.toBeInTheDocument()
    expect(oeuvres.fetchWork).not.toHaveBeenCalled()
  })
})

describe('close titles', () => {
  it('are offered to open, three at most, without saying where the volume stands', async () => {
    api.searchEntities.mockResolvedValue(['Party', 'Film', 'Log', 'Zoo'].map((t) => ({ id: t, title: `One Piece ${t}`, attributes: {} })))
    await scanned()

    const links = await screen.findAllByRole('button', { name: /^Ouvrir la fiche de/ })
    expect(links.map((l) => l.textContent)).toEqual(['Party', 'Film', 'Log'].map((t) => `Ouvrir la fiche de « One Piece ${t} »`))
    expect(screen.queryByText('Pas chez toi')).not.toBeInTheDocument()
  })

  it('leave out a work found by its author only', async () => {
    api.searchEntities.mockResolvedValue([{ id: 'other', title: 'Dragon Ball', attributes: { author: 'One Piece' } }])
    await scanned()

    expect(await screen.findByRole('button', { name: 'Je l’achète' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Ouvrir la fiche de/ })).not.toBeInTheDocument()
  })

  it('stay out when the work itself is known', async () => {
    api.searchEntities.mockResolvedValue([{ id: 'party', title: 'One Piece Party', attributes: {} }, { id: 'op', title: 'One Piece', attributes: {} }])
    oeuvres.fetchWork.mockResolvedValue({ elements: [] })
    await scanned()

    expect(await screen.findAllByRole('button', { name: /^Ouvrir la fiche de/ })).toHaveLength(1)
  })
})

describe('a scan that fails', () => {
  it('says the volume was not added when the add is refused, and closes the menu', async () => {
    api.quickAdd.mockRejectedValue(new ApiError(500, 'Le serveur a refusé'))
    rendre()
    await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '9782723488525')
    await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Je l’achète' }))

    expect(
      await screen.findByText("One Piece n'a pas été ajouté : Le serveur a refusé - rescanne pour réessayer"),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the load error of the collection types instead of saying no Manga type exists', async () => {
    api.listEntityTypes.mockRejectedValue(new ApiError(500, 'Le serveur ne répond pas'))
    rendre()

    expect(await screen.findByText('Le serveur ne répond pas')).toBeInTheDocument()
    expect(screen.queryByText(/La catégorie Manga n’existe pas/)).not.toBeInTheDocument()
  })
})

describe('a code nobody knows', () => {
  const GAME = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
  const hades = { id: 'hades', entityTypeId: GAME.id, title: 'Hades', attributes: {} }
  const learnedCandidate = { source: 'LEARNED', externalId: 'hades', title: 'Hades', imageUrl: null, attributes: {}, volume: null }

  async function scanGame() {
    rendre()
    await userEvent.type(await screen.findByLabelText('Ou saisis le code-barres'), '4006381333931')
    await userEvent.click(screen.getByRole('button', { name: 'Chercher' }))
  }

  async function answer() {
    await userEvent.type(await screen.findByLabelText('Titre de l’œuvre'), 'Had')
    await userEvent.click(await screen.findByRole('button', { name: 'Hades' }))
  }

  beforeEach(() => {
    api.listEntityTypes.mockResolvedValue([MANGA, GAME])
    api.searchEntities.mockResolvedValue([hades])
    api.getEntity.mockResolvedValue(hades)
    oeuvres.fetchWork.mockResolvedValue({ elements: [] })
    metadata.learnBarcode.mockResolvedValue(undefined)
  })

  it.each([
    ['no source knows it', () => metadata.lookupBarcode.mockResolvedValueOnce(null)],
    ['a book source is silent', () => metadata.lookupBarcode.mockRejectedValueOnce(new ApiError(503, 'Panne'))],
  ])('is taught when %s, then goes on as a scan, and only "Je l’achète" adds it', async (_case, given) => {
    given()
    metadata.lookupBarcode.mockResolvedValue(learnedCandidate)
    await scanGame()
    await answer()

    expect(metadata.learnBarcode).toHaveBeenCalledWith('4006381333931', 'hades')
    expect(await screen.findByRole('dialog', { name: 'Hades' })).toBeInTheDocument()
    expect(screen.queryByText('Numéro de tome non détecté')).not.toBeInTheDocument()
    expect(api.quickAdd).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Je l’achète' }))
    expect(api.quickAdd).toHaveBeenCalledWith(expect.objectContaining({ entityTypeId: GAME.id, title: 'Hades' }))
  })

  it('is corrected from the menu of the wrong work', async () => {
    metadata.lookupBarcode.mockResolvedValue({ ...learnedCandidate, externalId: 'celeste', title: 'Celeste' })
    await scanGame()
    await userEvent.click(await screen.findByRole('button', { name: 'Ce n’est pas cette œuvre' }))
    metadata.lookupBarcode.mockResolvedValue(learnedCandidate)
    await answer()

    expect(metadata.learnBarcode).toHaveBeenCalledWith('4006381333931', 'hades')
    expect(await screen.findByRole('dialog', { name: 'Hades' })).toBeInTheDocument()
  })

  it('keeps the question open when the server refuses the answer', async () => {
    metadata.lookupBarcode.mockResolvedValue(null)
    metadata.learnBarcode.mockRejectedValue(new ApiError(409, 'Ce livre est déjà reconnu : Akira.'))
    await scanGame()
    await answer()

    expect(await screen.findByRole('alert')).toHaveTextContent('Ce livre est déjà reconnu : Akira.')
    expect(screen.getByLabelText('Titre de l’œuvre')).toBeInTheDocument()
  })
})
