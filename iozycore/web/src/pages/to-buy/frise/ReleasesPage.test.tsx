/**
 * <b>Sorties: a timeline around today, what comes out in the order of its
 * dates, filters read from the data, and the agenda subscription.</b>
 *
 * <p>What breaks silently here: releases out of order or with the wrong days, a category
 * that gets no chip because it is not one of the known universes, a missing
 * tap that writes (lot 251: a tap only chooses, the panel acts), a pre-order whose
 * "Annuler" does not put back the exact state, an owned release that offers it,
 * an empty year that says "nothing" when the sources were never read, a
 * subscription link written with the wrong scheme.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { ReleasesPage } from './ReleasesPage'
import { ToastProvider } from '@/common/components/Toast'
import { liensAbonnement, moisDansLaPhrase } from './releaseCalendar'
import { typeDeCollection } from '@/test/fixtures'
import { isoLocal } from '@/common/lib/releaseDate'
import type { ReleaseEntryDto, ToBuyLineDto } from '@/common/types/api'

const insights = vi.hoisted(() => ({ getReleaseCalendar: vi.fn(), getReleaseRefreshStatus: vi.fn(), startReleaseRefresh: vi.fn() }))
vi.mock('@/common/api/insights', () => insights)
const types = vi.hoisted(() => ({ listEntityTypes: vi.fn() }))
vi.mock('@/common/api/entityTypes', () => types)
const entities = vi.hoisted(() => ({ quickAdd: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
const ownerships = vi.hoisted(() => ({ listOwnerships: vi.fn(), deleteOwnership: vi.fn() }))
vi.mock('@/common/api/ownerships', () => ownerships)
const wishlist = vi.hoisted(() => ({ addToWishlist: vi.fn() }))
vi.mock('@/common/api/wishlist', () => wishlist)
const follows = vi.hoisted(() => ({ listFollowedWorks: vi.fn(), followWork: vi.fn() }))
vi.mock('@/common/api/followedWork', () => follows)
const calendar = vi.hoisted(() => ({ subscribeToCalendar: vi.fn(), revokeCalendarSubscription: vi.fn() }))
vi.mock('@/common/api/calendar', () => calendar)
const purchases = vi.hoisted(() => ({ listToBuy: vi.fn(), acquireElement: vi.fn() }))
vi.mock('@/common/api/purchases', () => purchases)
const auth = vi.hoisted(() => ({ estInvite: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => auth }))

const MANGA = { ...typeDeCollection('MANGA', 'Manga'), hasReleaseSource: true }
/** A type the owner made: nothing in the code knows it. */
const VINYLE = typeDeCollection('VINYLE_42', 'Vinyle')

/** A day from today, as the server writes it. */
function dans(jours: number): string {
  const d = new Date()
  return isoLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + jours))
}

function sortie(surcharges: Partial<ReleaseEntryDto>): ReleaseEntryDto {
  return {
    date: dans(5),
    precision: 'DAY',
    entityId: 'vinland',
    entityTitle: 'Vinland Saga',
    entityTypeId: MANGA.id,
    label: 'Tome 15 · Kurokawa',
    volumeNumber: 15,
    editionName: 'Kurokawa',
    coverImageUrl: null,
    relation: 'MISSING',
    source: 'GOOGLE_BOOKS',
    ...surcharges,
  }
}

const VINLAND = sortie({})
const DISQUE = sortie({ date: dans(40), entityId: 'ram', entityTitle: 'Random Access Memories', entityTypeId: VINYLE.id, label: '', volumeNumber: null, editionName: null, relation: 'OWNED', source: 'MANUAL' })
const FRIEREN = sortie({ date: dans(12), entityId: 'frieren', entityTitle: 'Frieren', label: 'Tome 15 · Ki-oon', editionName: 'Ki-oon', relation: 'WANTED' })

/** Out eight days ago, not here yet: the first group of "À acheter". */
const DANDADAN: ToBuyLineDto = {
  entityId: 'dandadan',
  entityTypeId: MANGA.id,
  title: 'Dandadan',
  coverImageUrl: null,
  kind: 'COMPLETE',
  collectorStatus: 'ONGOING',
  releaseDate: null,
  releasePrecision: null,
  elements: [{ key: 'volume-17', label: 'Tome 17', number: 17, coverImageUrl: null, state: 'MISSING', releaseDate: dans(-8) }],
}

function servir(entries: ReleaseEntryDto[]) {
  insights.getReleaseCalendar.mockImplementation(async (from: string, to: string) => ({ from, to, entries }))
}

function rendre() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  function enrobage({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/releases']}>
          <ToastProvider>{children}</ToastProvider>
        </MemoryRouter>
      </QueryClientProvider>
    )
  }
  return render(<ReleasesPage />, { wrapper: enrobage })
}

/** What the timeline says comes out, in its order: the name each release gives a screen reader. */
async function ceQuiSort(): Promise<string[]> {
  const liste = await screen.findByRole('list', { name: 'Ce qui sort' })
  return within(liste)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('a, button')?.getAttribute('aria-label') ?? '')
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.estInvite = false
  types.listEntityTypes.mockResolvedValue([MANGA, VINYLE])
  purchases.listToBuy.mockResolvedValue([])
  follows.listFollowedWorks.mockResolvedValue([])
  insights.getReleaseRefreshStatus.mockResolvedValue({ available: false, running: false, lastRun: null })
})

describe('ReleasesPage', () => {
  it('sets what comes out in the order of the dates, with its days, and asks the server for the coming year', async () => {
    servir([DISQUE, FRIEREN, VINLAND])
    rendre()

    expect(await ceQuiSort()).toEqual([
      'Vinland Saga, Tome 15 · Kurokawa, dans 5 jours',
      'Frieren, Tome 15 · Ki-oon, dans 12 jours',
      'Random Access Memories, dans 40 jours',
    ])
    expect(insights.getReleaseCalendar).toHaveBeenCalledWith(dans(0), expect.any(String))
  })

  it('opens on the next release in big, and counts what is announced and what is out and not here yet (A-21)', async () => {
    servir([FRIEREN, VINLAND, sortie({ date: dans(0).slice(0, 7) === dans(60).slice(0, 7) ? dans(90).slice(0, 7) : dans(60).slice(0, 7), precision: 'MONTH', entityId: 'berserk', entityTitle: 'Berserk', label: 'Tome 43', volumeNumber: 43 })])
    purchases.listToBuy.mockResolvedValue([DANDADAN])
    rendre()

    expect(await screen.findByRole('heading', { level: 2, name: 'Sorties : 5 jours avant Vinland Saga 15.' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: '1 sortie pas encore chez toi : Dandadan 17' })).toBeInTheDocument()
    expect(screen.getByText('annoncées').closest('li')).toHaveTextContent(/^3annoncées/)
    expect(screen.getByRole('button', { name: /^1 date à préciser : Berserk 43, en / })).toBeInTheDocument()
  })

  it('leaves room for the word "Aujourd’hui" when nothing is on its left', async () => {
    servir([VINLAND])
    rendre()

    await ceQuiSort()
    expect(screen.getByText('Aujourd’hui').parentElement).toHaveClass('ml-32')
  })

  it('outlines what is out and not here yet, and "Je l’ai" takes it out of the list', async () => {
    servir([VINLAND])
    purchases.listToBuy.mockResolvedValueOnce([DANDADAN]).mockResolvedValue([])
    purchases.acquireElement.mockResolvedValue({ ownershipId: 'o1', entityId: 'dandadan', variantId: null, wishRemoved: false })
    rendre()

    const groupe = await screen.findByRole('region', { name: 'Sortis, pas encore chez toi' })
    expect(within(groupe).getByText('en boutique depuis 8 jours')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dandadan 17, sorti, pas encore chez toi' })).toBeInTheDocument()

    await userEvent.click(within(groupe).getByRole('button', { name: "Dandadan, Tome 17 : je l'ai" }))
    expect(purchases.acquireElement).toHaveBeenCalledWith('dandadan', 'volume-17')
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Sortis, pas encore chez toi' })).not.toBeInTheDocument())
  })

  it('offers one chip per category that has a release, a custom type included', async () => {
    servir([VINLAND, FRIEREN, DISQUE])
    rendre()

    const filtres = await screen.findByRole('group', { name: 'Filtrer par catégorie' })
    expect(within(filtres).getAllByRole('button').map((b) => b.textContent)).toEqual(['Tout3', 'Manga2', 'Vinyle1'])

    await userEvent.click(within(filtres).getByRole('button', { name: /Vinyle/ }))
    // Filtered on the vinyl, the timeline keeps the record only.
    expect(await ceQuiSort()).toEqual(['Random Access Memories, dans 40 jours'])
  })

  it('writes nothing on a tap: the tap opens the panel of the release', async () => {
    servir([VINLAND, FRIEREN, DISQUE])
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: /^Frieren, Tome 15 · Ki-oon, dans 12 jours$/ }))

    expect(entities.quickAdd).not.toHaveBeenCalled()
    const volet = screen.getByRole('region', { name: 'Sortie choisie' })
    expect(within(volet).getByRole('heading', { name: 'Frieren' })).toHaveFocus()
    expect(within(volet).getByText('Dans tes envies, pas encore chez toi.')).toBeInTheDocument()
    expect(within(volet).getByRole('link', { name: /Ouvrir la fiche/ })).toHaveAttribute('href', '/entity/frieren')
  })

  it('pre-orders from the panel, and "Annuler" puts back the exact state: no copy, the wish again', async () => {
    ownerships.listOwnerships.mockResolvedValueOnce([{ id: 'ancien' }]).mockResolvedValueOnce([{ id: 'ancien' }, { id: 'nouveau' }])
    entities.quickAdd.mockResolvedValue({ entityId: 'frieren', matchedExistingEntity: true, variantId: 'v', matchedExistingVariant: false })
    ownerships.deleteOwnership.mockResolvedValue(undefined)
    wishlist.addToWishlist.mockResolvedValue({})
    servir([VINLAND, FRIEREN, DISQUE])
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: /^Frieren, Tome 15/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai précommandé' }))
    expect(entities.quickAdd).toHaveBeenCalledWith({
      entityTypeId: MANGA.id,
      title: 'Frieren',
      condition: 'NEW',
      volumeNumber: 15,
      edition: 'Ki-oon',
    })

    expect(await screen.findByText('Frieren, Tome 15 · Ki-oon : précommandé')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    await vi.waitFor(() => expect(wishlist.addToWishlist).toHaveBeenCalledWith({ entityId: 'frieren', volumeNumber: 15, edition: 'Ki-oon' }))
    // Only the copy this gesture made goes: the one that was there before stays.
    expect(ownerships.deleteOwnership).toHaveBeenCalledTimes(1)
    expect(ownerships.deleteOwnership).toHaveBeenCalledWith('nouveau')
  })

  it('follows the game again when its pre-order is undone', async () => {
    const zelda = sortie({ entityId: 'zelda', entityTitle: 'Zelda', entityTypeId: VINYLE.id, label: '', volumeNumber: null, editionName: null })
    ownerships.listOwnerships.mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: 'nouveau' }])
    entities.quickAdd.mockResolvedValue({ entityId: 'zelda', matchedExistingEntity: true, variantId: null, matchedExistingVariant: false })
    follows.listFollowedWorks.mockResolvedValue([{ entityId: 'zelda' }])
    servir([zelda])
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: /^Zelda, dans/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai précommandé' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Annuler' }))

    await vi.waitFor(() => expect(follows.followWork).toHaveBeenCalledWith('zelda'))
  })

  it('gives each date to confirm its own month', async () => {
    const now = new Date()
    const mois = (plus: number) => isoLocal(new Date(now.getFullYear(), now.getMonth() + plus, 1)).slice(0, 7)
    servir([
      sortie({ date: mois(2), precision: 'MONTH', entityId: 'a', entityTitle: 'Akira', volumeNumber: 1 }),
      sortie({ date: mois(4), precision: 'MONTH', entityId: 'b', entityTitle: 'Berserk', volumeNumber: 43 }),
    ])
    rendre()

    const ligne = (await screen.findByText('dates à préciser')).closest('li')
    expect(ligne).toHaveTextContent(new RegExp(`Akira 1, en ${moisDansLaPhrase(mois(2))} ; Berserk 43, en ${moisDansLaPhrase(mois(4))}`))
  })

  it('offers no pre-order for an owned release, and Escape gives the focus back to it', async () => {
    servir([VINLAND, DISQUE])
    rendre()

    const disque = await screen.findByRole('button', { name: 'Random Access Memories, dans 40 jours' })
    await userEvent.click(disque)
    const volet = screen.getByRole('region', { name: 'Sortie choisie' })
    expect(within(volet).getByText('Chez toi.')).toBeInTheDocument()
    expect(within(volet).queryByRole('button', { name: 'Je l’ai précommandé' })).not.toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'Sortie choisie' })).not.toBeInTheDocument()
    expect(disque).toHaveFocus()
  })

  it('lets a guest look without writing', async () => {
    auth.estInvite = true
    servir([VINLAND, FRIEREN])
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: /^Frieren, Tome 15/ }))
    const volet = screen.getByRole('region', { name: 'Sortie choisie' })
    expect(within(volet).getByRole('link', { name: /Ouvrir la fiche/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /précommandé/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: "S'abonner dans mon agenda" })).not.toBeInTheDocument()
  })

  it('tells an empty year apart from sources never read', async () => {
    servir([])
    insights.getReleaseRefreshStatus.mockResolvedValue({ available: true, running: false, lastRun: null })
    rendre()
    expect(await screen.findByText("Les sorties n'ont pas encore été cherchées.")).toBeInTheDocument()
  })

  it('asks for the first search once, in the empty state', async () => {
    servir([])
    insights.getReleaseRefreshStatus.mockResolvedValue({ available: true, running: false, lastRun: null })
    rendre()
    expect(await screen.findByRole('button', { name: 'Chercher les sorties' })).toBeInTheDocument()
    // The footnote line would repeat it with a second button.
    expect(screen.queryByText("Les sources de sorties n'ont pas encore été consultées.")).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mettre à jour maintenant' })).not.toBeInTheDocument()
  })

  it('does not send a guest to a refresh button they do not have', async () => {
    auth.estInvite = true
    servir([])
    insights.getReleaseRefreshStatus.mockResolvedValue({ available: true, running: false, lastRun: null })
    rendre()
    expect(await screen.findByText("Les sorties n'ont pas encore été cherchées.")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mettre à jour maintenant' })).not.toBeInTheDocument()
  })

  it('says nothing is announced when the sources were read', async () => {
    servir([])
    rendre()
    expect(await screen.findByText("Rien d'annoncé pour l'année qui vient.")).toBeInTheDocument()
  })

  it('shows the error of the server', async () => {
    insights.getReleaseCalendar.mockRejectedValue(new Error('Le serveur ne répond pas.'))
    rendre()
    expect(await screen.findByText('Le serveur ne répond pas.')).toBeInTheDocument()
  })

  it('gives the subscription links, and draws a new one on demand', async () => {
    servir([VINLAND])
    calendar.subscribeToCalendar
      .mockResolvedValueOnce({ token: 'abc', feedPath: '/api/public/calendar/abc.ics', createdAt: '2026-11-08T10:00:00Z' })
      .mockResolvedValueOnce({ token: 'xyz', feedPath: '/api/public/calendar/xyz.ics', createdAt: '2026-11-08T11:00:00Z' })
    calendar.revokeCalendarSubscription.mockResolvedValue(undefined)
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: "S'abonner dans mon agenda" }))
    const webcal = await screen.findByRole('textbox', { name: 'Lien webcal://' })
    expect(webcal).toHaveValue(`webcal://${window.location.host}/api/public/calendar/abc.ics`)
    expect(screen.getByRole('textbox', { name: 'Lien https://' })).toHaveValue(`${window.location.origin}/api/public/calendar/abc.ics`)

    // Two steps: the first click only asks, and "Annuler" leaves the link alive.
    await userEvent.click(screen.getByRole('button', { name: 'Nouveau lien' }))
    expect(screen.getByText("Couper l'ancien lien ?")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(calendar.revokeCalendarSubscription).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Nouveau lien' }))
    await userEvent.click(screen.getByRole('button', { name: "Oui, couper l'ancien lien" }))
    expect(await screen.findByDisplayValue(`${window.location.origin}/api/public/calendar/xyz.ics`)).toBeInTheDocument()
    expect(calendar.revokeCalendarSubscription).toHaveBeenCalledTimes(1)
  })

  it('never leaves a revoked link on screen when the new one fails, and tries again', async () => {
    servir([VINLAND])
    calendar.subscribeToCalendar
      .mockResolvedValueOnce({ token: 'abc', feedPath: '/api/public/calendar/abc.ics', createdAt: '2026-11-08T10:00:00Z' })
      .mockRejectedValueOnce(new Error('Le serveur ne répond pas.'))
      .mockResolvedValueOnce({ token: 'xyz', feedPath: '/api/public/calendar/xyz.ics', createdAt: '2026-11-08T11:00:00Z' })
    calendar.revokeCalendarSubscription.mockResolvedValue(undefined)
    rendre()

    await userEvent.click(await screen.findByRole('button', { name: "S'abonner dans mon agenda" }))
    await screen.findByRole('textbox', { name: 'Lien webcal://' })
    await userEvent.click(screen.getByRole('button', { name: 'Nouveau lien' }))
    await userEvent.click(screen.getByRole('button', { name: "Oui, couper l'ancien lien" }))

    expect(await screen.findByText('Le serveur ne répond pas.')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Copier/ })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByDisplayValue(`${window.location.origin}/api/public/calendar/xyz.ics`)).toBeInTheDocument()
    expect(screen.queryByText('Le serveur ne répond pas.')).not.toBeInTheDocument()
    expect(calendar.revokeCalendarSubscription).toHaveBeenCalledTimes(1)
  })
})

describe('liensAbonnement', () => {
  it('writes the same feed as https:// and webcal://', () => {
    expect(liensAbonnement('/api/public/calendar/t.ics', 'https://iozy.example')).toEqual({
      https: 'https://iozy.example/api/public/calendar/t.ics',
      webcal: 'webcal://iozy.example/api/public/calendar/t.ics',
    })
    expect(liensAbonnement('/api/public/calendar/t.ics', 'http://localhost:5173').webcal).toBe('webcal://localhost:5173/api/public/calendar/t.ics')
  })
})
