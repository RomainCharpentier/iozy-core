/**
 * <b>My collection, filtered by tag.</b>
 *
 * <p>The panel has its own tests ({@code CollectionFilters.test.tsx}): it
 * lists the tags and reports the one that is chosen. What it cannot prove
 * is that the screen <b>uses</b> it - a `porteLeTag` forgotten in the filtering
 * leaves a perfectly working panel in front of a grid that does not move.
 * This is exactly the state in which tags have lived until now:
 * possible to set, and without effect.
 *
 * <p>The data comes from {@code useDonneesCollection}, replaced here: this
 * hook has its four queries and its own contract, and this test is about
 * the filtering, not about the loading.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { ShelfPage } from './ShelfPage'
import { edition, oeuvre, possession, progressionDe, tag, tome, typeDeCollection } from '@/test/fixtures'

const apiTags = vi.hoisted(() => ({ listTags: vi.fn(), createTag: vi.fn(), attachTag: vi.fn(), detachTag: vi.fn() }))
vi.mock('@/common/api/tags', () => apiTags)

const apiInsights = vi.hoisted(() => ({ getStats: vi.fn(), getCollectionValue: vi.fn(), getTimeline: vi.fn() }))
vi.mock('@/common/api/insights', () => apiInsights)

const donnees = vi.hoisted(() => ({ useDonneesCollection: vi.fn() }))
vi.mock('./useDonneesCollection', () => donnees)

const apiWorks = vi.hoisted(() => ({ listWorks: vi.fn() }))
vi.mock('@/common/api/works', () => apiWorks)

const apiExperiences = vi.hoisted(() => ({ listAllExperiences: vi.fn() }))
vi.mock('@/common/api/experiences', () => apiExperiences)

const LU = tag('Lu')
const MANGA = typeDeCollection('MANGA', 'Manga')

const BERSERK = oeuvre({ titre: 'Berserk', typeId: MANGA.id, tomes: [tome(1)], tags: [LU.id] })
const VAGABOND = oeuvre({ titre: 'Vagabond', typeId: MANGA.id, tomes: [tome(1)] })

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  apiWorks.listWorks.mockResolvedValue([])
  apiTags.listTags.mockResolvedValue([LU])
  apiExperiences.listAllExperiences.mockResolvedValue([])
  const possessions = [
    possession({ entityId: BERSERK.id, variantId: 'tome-1' }),
    possession({ entityId: VAGABOND.id, variantId: 'tome-1' }),
  ]
  donnees.useDonneesCollection.mockReturnValue({
    entities: [BERSERK, VAGABOND],
    entityTypes: [MANGA],
    ownerships: possessions,
    progression: new Map(),
    // Both works are owned: without that, the All/Owned/Wishes filter
    // would remove them before the tag even has its say, and the test
    // would pass for the wrong reason.
    owned: new Set(['tome-1']),
    oeuvresVoulues: new Set<string>(),
    oeuvresSuivies: new Set<string>(),
    tomesVoulus: new Set<string>(),
    wishlist: { entries: [], variantsVoulus: new Set<string>(), isLoading: false },
    chargement: false,
    typesLus: true,
    listeChargee: true,
    erreurs: [],
  })
})

/** Opens the panel and chooses a tag - the complete gesture, from the screen. */
async function filtrerSur(nomDuTag: string) {
  await userEvent.click(await screen.findByRole('button', { name: /Filtres/ }))
  await userEvent.click(await screen.findByRole('radio', { name: nomDuTag }))
}

/** A second category next to the mangas, with the data the page reads. */
const JEU = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
const HADES = oeuvre({ titre: 'Hades', typeId: JEU.id })
const CELESTE = oeuvre({ titre: 'Celeste', typeId: JEU.id })
const ALIEN = oeuvre({ titre: 'Alien', typeId: JEU.id })

function avecLesJeux() {
  const base = donnees.useDonneesCollection()
  donnees.useDonneesCollection.mockReturnValue({
    ...base,
    entities: [...base.entities, HADES, CELESTE, ALIEN],
    entityTypes: [MANGA, JEU],
    ownerships: [...base.ownerships, ...[HADES, CELESTE, ALIEN].map((j) => possession({ entityId: j.id }))],
  })
}

function queLesJeux() {
  donnees.useDonneesCollection.mockReturnValue({
    ...donnees.useDonneesCollection(),
    entities: [HADES, CELESTE],
    entityTypes: [MANGA, JEU],
    ownerships: [HADES, CELESTE].map((j) => possession({ entityId: j.id })),
    owned: new Set<string>(),
  })
}

describe('the rooms', () => {
  it('never announces an empty collection when it could not be read', () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      ownerships: [],
      owned: new Set(),
      ownershipsFailed: true,
      erreurs: ['panne'],
    })
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getByText('Collection indisponible')).toBeInTheDocument()
    expect(screen.queryByText('Aucun objet dans ta collection')).not.toBeInTheDocument()
  })

  it('does not offer "À compléter" for a game whose expansion is catalogued', () => {
    queLesJeux()
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [{ ...HADES, variants: [tome(null, { libelle: 'Extension' })] }],
    })
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.queryByRole('button', { name: /À compléter/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /À compléter/ })).not.toBeInTheDocument()
  })

  it('shows the volumes and my rating under each cover, what is not mine last', async () => {
    const voulue = oeuvre({ titre: 'Akira', typeId: MANGA.id })
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [VAGABOND, BERSERK, voulue],
      oeuvresVoulues: new Set([voulue.id]),
      progression: progressionDe(BERSERK, edition({ possedes: [1], total: 16 })),
    })
    apiExperiences.listAllExperiences.mockResolvedValue([{ id: 'x', entityId: BERSERK.id, variantId: null, occurredAt: '2026-01-02', rating: 8, comment: null }])
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.click(screen.getByRole('radio', { name: 'Jaquettes' }))

    const grille = within(screen.getByRole('region', { name: 'Manga' }))
    expect(await grille.findByRole('button', { name: /Berserk.*8 sur 10/ })).toHaveTextContent('1 sur 16 · 8')
    expect(grille.getAllByRole('button').map((b) => b.title)).toEqual(['Berserk', 'Vagabond', 'Akira'])
    expect(grille.getByRole('button', { name: /Akira/ })).toHaveTextContent('Dans tes envies')
    // The page of a work comes back to the cover it left.
    expect(grille.getByRole('button', { name: /Akira/ }).querySelector('[data-face]')).not.toBeNull()
  })

  it('keeps one category when asked', async () => {
    avecLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.click(within(screen.getByRole('group', { name: 'Catégorie' })).getByRole('button', { name: 'Manga' }))

    expect(screen.queryByRole('region', { name: 'Jeu vidéo' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /^Tout\s*2$/ })).toBeInTheDocument()
  })

  it('opens one room per category, the fullest first, each with its name', () => {
    avecLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Jeu vidéo', 'Manga'])
    expect(within(screen.getByRole('group', { name: 'Catégorie' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['Tout', 'Jeu vidéo', 'Manga'])
  })

  it('with one category, offers no choice of category', () => {
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.queryByRole('group', { name: 'Catégorie' })).not.toBeInTheDocument()
  })

  it('keeps a work in a decided place: by title', () => {
    avecLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })
    const salle = screen.getByRole('region', { name: 'Jeu vidéo' })

    const titres = within(salle).getAllByRole('button').map((b) => b.getAttribute('title'))

    expect(titres).toEqual(['Alien', 'Celeste', 'Hades'])
  })

  it('keeps the name of the rooms when a tag leaves only one of them', async () => {
    avecLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })

    await filtrerSur('Lu')

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Jeu vidéo' })).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { level: 2, name: 'Manga' })).toBeInTheDocument()
  })

  it('chooses a category by its name, with its tools and its own filters', async () => {
    avecLesJeux()
    localStorage.setItem('iozycore.preferencesCollection', JSON.stringify({ filtre: 'completer' }))
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [BERSERK, VAGABOND, { ...HADES, attributes: { igdbId: '1' } }],
    })
    render(<ShelfPage />, { wrapper: enrobage })
    expect(screen.queryByRole('button', { name: /Compléter les éditeurs/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('radio', { name: /^Tout/ }))
    await userEvent.click(await screen.findByRole('link', { name: 'Jeu vidéo' }))

    expect(screen.getByRole('button', { name: /Compléter les éditeurs/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Manga' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /À compléter/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Jeu vidéo' })).not.toBeInTheDocument()
  })

  it('keeps only the complete series when asked', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      progression: new Map([...progressionDe(BERSERK, edition({ possedes: [1], total: 1 })), ...progressionDe(VAGABOND, edition({ possedes: [1], total: 9 }))]),
    })
    render(<ShelfPage />, { wrapper: enrobage })

    await filtrerSur('Complètes')

    await waitFor(() => expect(screen.queryByRole('button', { name: /Vagabond/ })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
  })

  it('shows every work on the shelves, with its count and my rating, what is not mine last', async () => {
    const voulue = oeuvre({ titre: 'Akira', typeId: MANGA.id })
    const mangas = Array.from({ length: 14 }, (_, i) => oeuvre({ titre: `Manga ${String(i).padStart(2, '0')}`, typeId: MANGA.id }))
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [voulue, BERSERK, ...mangas],
      ownerships: [possession({ entityId: BERSERK.id, variantId: 'tome-1' }), ...mangas.map((m) => possession({ entityId: m.id }))],
      oeuvresVoulues: new Set([voulue.id]),
      progression: progressionDe(BERSERK, edition({ possedes: [1], total: 16 })),
    })
    apiExperiences.listAllExperiences.mockResolvedValue([{ id: 'x', entityId: BERSERK.id, variantId: null, occurredAt: '2026-01-02', rating: 8, comment: null }])
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getByRole('radio', { name: 'Étagères' })).toBeChecked()
    expect(await screen.findByRole('button', { name: /Berserk.*8 sur 10/ })).toHaveTextContent('1 sur 16 · 8')
    const titres = within(screen.getByRole('region', { name: 'Manga' })).getAllByRole('button').map((b) => b.title)
    expect(titres).toHaveLength(16)
    expect(titres.at(-1)).toBe('Akira')
    expect(screen.getByRole('button', { name: 'Akira, Dans tes envies' })).toBeInTheDocument()
  })

  it('says large how many objects one has, and follows the category', async () => {
    avecLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })
    expect(screen.getByText('objets dans ta collection', { exact: false }).closest('p')).toHaveTextContent('5 objets dans ta collection 5 titres')

    await userEvent.click(within(screen.getByRole('group', { name: 'Catégorie' })).getByRole('button', { name: 'Manga' }))
    expect(screen.getByText('objets dans ta collection', { exact: false }).closest('p')).toHaveTextContent('2 objets dans ta collection 2 titres')
  })

  it('offers no way to choose another order', () => {
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.queryByText('Trier')).not.toBeInTheDocument()
    expect(screen.queryByText('Regrouper')).not.toBeInTheDocument()
  })
})

/** One line of GET /works. */
const progression = (entityId: string, title: string, ownedCount = 1, totalCount: number | null = 4) => ({
  entityId,
  entityTypeId: MANGA.id,
  title,
  coverImageUrl: null,
  collectorStatus: 'ONGOING',
  ownedCount,
  totalCount,
  missingCount: totalCount === null ? 0 : totalCount - ownedCount,
})

/** The titles of the table, from top to bottom. */
const titres = () => screen.getAllByRole('link', { name: /Berserk|Vagabond|Monster/ }).map((lien) => lien.textContent)

describe('the list view', () => {
  it('keeps the works the filter keeps, one only followed included', async () => {
    // Monster is followed, neither owned nor wished: the server lists no progress for it.
    const monster = oeuvre({ titre: 'Monster', typeId: MANGA.id, tomes: [tome(1)] })
    const avant = donnees.useDonneesCollection()
    donnees.useDonneesCollection.mockReturnValue({
      ...avant,
      entities: [BERSERK, VAGABOND, monster],
      oeuvresSuivies: new Set([BERSERK.id, monster.id]),
    })
    apiWorks.listWorks.mockResolvedValue([progression(BERSERK.id, 'Berserk'), progression(VAGABOND.id, 'Vagabond')])
    render(<ShelfPage />, { wrapper: enrobage })

    await userEvent.click(screen.getByRole('radio', { name: 'Liste' }))
    expect(await screen.findByRole('link', { name: /Vagabond/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('radio', { name: /Suivies/ }))
    expect(screen.queryByRole('link', { name: /Vagabond/ })).not.toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Berserk/ })).toHaveTextContent('1/4')
    expect(screen.getByRole('row', { name: /Monster/ })).toHaveTextContent('suivie')
    expect(screen.getByRole('row', { name: /Monster/ })).not.toHaveTextContent('0')
  })

  it('sorts by my rating, then reversed, what has no rating always last', async () => {
    const monster = oeuvre({ titre: 'Monster', typeId: MANGA.id, tomes: [tome(1)] })
    const avant = donnees.useDonneesCollection()
    donnees.useDonneesCollection.mockReturnValue({
      ...avant,
      entities: [BERSERK, VAGABOND, monster],
      ownerships: [...avant.ownerships, possession({ entityId: monster.id, variantId: 'tome-1' })],
    })
    apiWorks.listWorks.mockResolvedValue([])
    apiExperiences.listAllExperiences.mockResolvedValue([
      { id: 'x1', entityId: VAGABOND.id, variantId: null, occurredAt: '2026-01-02', rating: 9, comment: null },
      { id: 'x2', entityId: monster.id, variantId: null, occurredAt: '2026-01-02', rating: 0, comment: null },
    ])
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.click(screen.getByRole('radio', { name: 'Liste' }))
    await screen.findByRole('table')
    expect(titres()).toEqual(['Berserk', 'Monster', 'Vagabond'])

    await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    expect(titres()).toEqual(['Vagabond', 'Monster', 'Berserk'])
    await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    expect(titres()).toEqual(['Monster', 'Vagabond', 'Berserk'])
    expect(screen.getByRole('columnheader', { name: 'Note' })).toHaveAttribute('aria-sort', 'ascending')
  })

  it('says the day the first copy came in, not the last one', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      ownerships: [
        { ...possession({ entityId: BERSERK.id, variantId: 'tome-1' }), acquiredAt: '2026-05-02' },
        { ...possession({ entityId: BERSERK.id, variantId: 'tome-2' }), acquiredAt: '2024-08-18' },
      ],
    })
    apiWorks.listWorks.mockResolvedValue([progression(BERSERK.id, 'Berserk')])
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.click(screen.getByRole('radio', { name: 'Liste' }))

    expect(await screen.findByRole('row', { name: /Berserk/ })).toHaveTextContent(/18 août 2024/)
  })
})

describe('the filter typed', () => {
  it('keeps what holds the words, by its author or its publisher too, and clears', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [{ ...BERSERK, attributes: { mangaka: 'Kentarō Miura', publisher: 'Glénat' } }, VAGABOND],
    })
    render(<ShelfPage />, { wrapper: enrobage })
    const champ = screen.getByRole('textbox', { name: 'Filtrer ma collection' })

    await userEvent.type(champ, 'miura glenat')
    expect(screen.getByRole('link', { name: 'Chercher « miura glenat » ailleurs' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Berserk/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Vagabond/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Manga' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\?q=miura\+glenat&categorie=/),
    )

    await userEvent.click(screen.getByRole('button', { name: 'Effacer le filtre' }))
    expect(champ).toHaveValue('')
    expect(screen.getByRole('button', { name: /^Vagabond/ })).toBeInTheDocument()
  })

  it('finds nothing: offers to look for the same text elsewhere', async () => {
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.type(screen.getByRole('textbox', { name: 'Filtrer ma collection' }), 'one & two')

    expect(screen.getByText('Rien pour « one & two ».')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Chercher « one & two » ailleurs' })).toHaveAttribute(
      'href',
      '/add?q=one%20%26%20two',
    )
  })
})

describe('the figures', () => {
  it('unfold under the figure, in place of the Statistiques page, and fold back', async () => {
    apiInsights.getStats.mockResolvedValue({
      totalEntities: 2,
      totalActiveOwnerships: 2,
      wishlistCount: 0,
      experiencesThisYear: 3,
      byType: [{ entityTypeCode: 'MANGA', entityTypeLabel: 'Manga', activeOwnershipCount: 2, entityCount: 2, experienceCount: 3, averageRating: null }],
      topTags: [],
    })
    apiInsights.getCollectionValue.mockReturnValue(new Promise(() => {}))
    apiInsights.getTimeline.mockResolvedValue([])
    render(<ShelfPage />, { wrapper: enrobage })

    await userEvent.click(screen.getByRole('button', { name: 'Les chiffres' }))

    expect(await screen.findByRole('heading', { name: 'Par catégorie' })).toBeInTheDocument()
    expect(screen.getByText('Aucune envie · 3 expériences cette année')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fermer les chiffres' }))
    expect(screen.queryByRole('heading', { name: 'Par catégorie' })).not.toBeInTheDocument()
  })
})

describe('the arrangement of the video games', () => {
  it('names the console of the copy and the publisher of the work', () => {
    const zelda = { ...oeuvre({ titre: 'Zelda', typeId: JEU.id }), attributes: { publisher: 'Nintendo', platforms: 'PC, Nintendo Switch' } }
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [zelda, HADES],
      entityTypes: [JEU],
      ownerships: [possession({ entityId: zelda.id, console: 'Nintendo Switch' }), possession({ entityId: HADES.id })],
      owned: new Set<string>(),
    })
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getByRole('heading', { name: 'Nintendo Switch' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nintendo' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Console à préciser' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Éditeur inconnu' })).toBeInTheDocument()
  })

  it('needs no answer for a game that only exists on one console', () => {
    const celeste = { ...oeuvre({ titre: 'Seule', typeId: JEU.id }), attributes: { platforms: 'PC (Microsoft Windows)' } }
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [celeste],
      entityTypes: [JEU],
      ownerships: [possession({ entityId: celeste.id })],
      owned: new Set<string>(),
    })
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getByRole('heading', { name: 'PC' })).toBeInTheDocument()
  })
})

describe('the view', () => {
  it('remembers the compact view from one visit to the next', async () => {
    const { unmount } = render(<ShelfPage />, { wrapper: enrobage })

    await userEvent.click(screen.getByRole('radio', { name: 'Compact' }))
    unmount()
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.getByRole('radio', { name: 'Compact' })).toBeChecked()
  })

  it('keeps every work in both views', async () => {
    render(<ShelfPage />, { wrapper: enrobage })

    await userEvent.click(screen.getByRole('radio', { name: 'Compact' }))

    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Vagabond/ })).toBeInTheDocument()
  })
})

describe('"À compléter"', () => {
  it('counts as titles only what is owned: a work only wished is said apart', () => {
    const voulue = oeuvre({ titre: 'Pluto', typeId: MANGA.id })
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [BERSERK, VAGABOND, voulue],
      oeuvresVoulues: new Set([voulue.id]),
    })
    render(<ShelfPage />, { wrapper: enrobage })

    const region = screen.getByRole('region', { name: 'Manga' })
    expect(within(region).getByText('2')).toBeInTheDocument()
    expect(within(region).getByText('1 pas encore à toi')).toBeInTheDocument()
  })

  it('keeps only the owned series that lack a volume', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      progression: new Map([
        ...progressionDe(BERSERK, edition({ possedes: [1], total: 3 })),
        ...progressionDe(VAGABOND, edition({ possedes: [1], total: 1 })),
      ]),
    })
    render(<ShelfPage />, { wrapper: enrobage })

    await userEvent.click(screen.getByRole('radio', { name: /À compléter/ }))

    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Vagabond/ })).not.toBeInTheDocument()
  })

  it('leaves out a series whose missing volume is set aside, and a paused one', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      progression: new Map([
        ...progressionDe(BERSERK, edition({ possedes: [1], total: 3 })),
        ...progressionDe(VAGABOND, edition({ possedes: [1], total: 2 })),
      ]),
    })
    apiWorks.listWorks.mockResolvedValue([{ entityId: BERSERK.id, missingCount: 2 }, { entityId: VAGABOND.id, missingCount: 0 }])
    render(<ShelfPage />, { wrapper: enrobage })
    await userEvent.click(screen.getByRole('radio', { name: /À compléter/ }))

    await waitFor(() => expect(screen.queryByRole('button', { name: /Vagabond/ })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
  })

  it('is not offered to a collection without volumes, even when it was remembered', () => {
    localStorage.setItem('iozycore.preferencesCollection', JSON.stringify({ filtre: 'completer' }))
    queLesJeux()
    render(<ShelfPage />, { wrapper: enrobage })

    expect(screen.queryByRole('radio', { name: /À compléter/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Hades/ })).toBeInTheDocument()
  })
})

describe('the tag filter', () => {
  it("keeps only the works that carry the tag", async () => {
    render(<ShelfPage />, { wrapper: enrobage })
    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Vagabond/ })).toBeInTheDocument()

    await filtrerSur('Lu')

    await waitFor(() => expect(screen.queryByRole('button', { name: /Vagabond/ })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: /Berserk/ })).toBeInTheDocument()
  })

  it('counts in the badge of the Filtres button', async () => {
    render(<ShelfPage />, { wrapper: enrobage })

    await filtrerSur('Lu')

    // The badge announced "1" hard-coded, whatever the number of filters
    // set: it now counts.
    expect(screen.getByRole('button', { name: /Filtres/ })).toHaveTextContent('1')
  })

  it('is released when going back to "Tous"', async () => {
    render(<ShelfPage />, { wrapper: enrobage })
    await filtrerSur('Lu')
    await waitFor(() => expect(screen.queryByRole('button', { name: /Vagabond/ })).not.toBeInTheDocument())

    await userEvent.click(screen.getByRole('radio', { name: 'Tous' }))

    await waitFor(() => expect(screen.getByRole('button', { name: /Vagabond/ })).toBeInTheDocument())
  })

  it('leaves an empty screen that says why, and how to get out of it', async () => {
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entities: [VAGABOND], // no work carries the tag
    })
    render(<ShelfPage />, { wrapper: enrobage })

    await filtrerSur('Lu')

    expect(await screen.findByText('Rien ne correspond à ces filtres.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Réinitialiser les filtres' })).toBeInTheDocument()
  })
})
