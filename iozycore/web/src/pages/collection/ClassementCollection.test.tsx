/**
 * <b>The Classement view of Collection.</b> The ratings make the ranking. A
 * rating given here lands on the experience that already carries mine, and
 * "Annuler" gives back exactly what was there.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExperienceResponse } from '@/common/types/api'
import { oeuvre, possession, typeDeCollection } from '@/test/fixtures'
import { AplatClassement, CategoriesClassement, ListesClassement } from './AfficheClassement'
import { ClassementCollection } from './ClassementCollection'

const tierLists = vi.hoisted(() => ({ createTierList: vi.fn(), listTierLists: vi.fn() }))
vi.mock('@/common/api/tierLists', () => tierLists)
const api = vi.hoisted(() => ({
  listAllExperiences: vi.fn(),
  listExperiences: vi.fn(),
  recordExperience: vi.fn(),
  updateExperience: vi.fn(),
  deleteExperience: vi.fn(),
}))
vi.mock('@/common/api/experiences', () => api)
const donnees = vi.hoisted(() => ({ useDonneesCollection: vi.fn() }))
vi.mock('./useDonneesCollection', () => donnees)
const toast = vi.hoisted(() => vi.fn())
vi.mock('@/common/lib/toast', () => ({ useToast: () => toast }))

const MANGA = { ...typeDeCollection('MANGA', 'Manga'), allowedExperienceTypes: ['IN_PROGRESS', 'READ'] }
const JEU = { ...typeDeCollection('VIDEO_GAME', 'Jeu vidéo'), allowedExperienceTypes: ['PLAYED'] }
const manga = (titre: string) => oeuvre({ titre, typeId: MANGA.id })
const WORKS = [manga('Berserk'), manga('Monster'), manga('Pluto'), manga('Vagabond'), manga('Akira'), oeuvre({ titre: 'Hades', typeId: JEU.id })]

const experience = (id: string, entityId: string, patch: Partial<ExperienceResponse>): ExperienceResponse => ({
  id, entityId, variantId: null, experienceType: 'READ', occurredAt: '2026-01-02', rating: null, comment: null, shared: false, ...patch,
})

let server: ExperienceResponse[]
beforeEach(() => {
  vi.resetAllMocks()
  server = [
    experience('m', 'monster', { rating: 9, comment: 'Relu', shared: true }),
    experience('p', 'pluto', { rating: 6 }),
    // Rated, then sold: the opinion stays.
    experience('a', 'akira', { rating: 10 }),
    // The rating of one volume is not the rating of the work.
    experience('v', 'vagabond', { rating: 8, variantId: 'tome-1' }),
    experience('h', 'hades', { rating: 7, experienceType: 'PLAYED' }),
  ]
  donnees.useDonneesCollection.mockReturnValue({
    entities: WORKS,
    entityTypes: [MANGA, JEU],
    ownerships: [
      ...['berserk', 'monster', 'pluto', 'vagabond', 'hades'].map((entityId) => possession({ entityId })),
      possession({ entityId: 'akira', statut: 'SOLD' }),
    ],
    chargement: false,
    typesLus: true,
    listeChargee: true,
  })
  tierLists.listTierLists.mockResolvedValue([])
  api.listAllExperiences.mockImplementation(async () => server)
  api.listExperiences.mockImplementation(async (id) => server.filter((e) => e.entityId === id))
  api.recordExperience.mockImplementation(async (body) => {
    const created = experience(`new-${body.entityId}`, body.entityId, body)
    server = [...server, created]
    return created
  })
  api.updateExperience.mockImplementation(async (id, body) => {
    server = server.map((e) => (e.id === id ? { ...e, ...body } : e))
    return server.find((e) => e.id === id)
  })
  api.deleteExperience.mockImplementation(async (id) => {
    server = server.filter((e) => e.id !== id)
  })
})

function show() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/collection?vue=classement']}>
        <AplatClassement />
        <CategoriesClassement />
        <ClassementCollection />
        <ListesClassement className="" />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
const covers = (row: string) => within(screen.getByRole('listitem', { name: row })).getAllByRole('button', { name: /, (à noter|noté)/ }).map((b) => b.getAttribute('aria-label'))

describe('the Classement view', () => {
  it('ranks by my ratings, the best first, then what is owned and not rated', async () => {
    show()
    expect(await screen.findByText('titres à noter')).toBeInTheDocument()
    expect(screen.getByText('3 notés sur 5')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((row) => row.getAttribute('aria-label'))).toEqual(['Noté 10', 'Noté 9', 'Noté 6', 'À noter'])
    expect(covers('Noté 10')).toEqual(['Akira, noté 10'])
    expect(covers('À noter')).toEqual(['Berserk, à noter', 'Vagabond, à noter'])

    await userEvent.click(screen.getByRole('button', { name: /Jeu vidéo/ }))
    expect(screen.getByRole('heading', { name: 'Classement · Jeu vidéo' })).toBeInTheDocument()
    expect(screen.getByText('Tout est noté.')).toBeInTheDocument()
  })

  it('says the failure instead of an empty ranking, and keeps the named lists in reach', async () => {
    tierLists.listTierLists.mockImplementation(async (id) => (id === MANGA.id ? [{ id: 'l1', name: 'Seinen', rankedCount: 1, itemCount: 2 }] : []))
    api.listAllExperiences.mockRejectedValue(new Error('Serveur injoignable'))
    show()
    expect(await screen.findByText('Serveur injoignable')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
    expect(screen.queryByText("Rien à noter pour l'instant")).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Seinen/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nouveau classement' })).toBeInTheDocument()
  })

  it('does not say "nothing" when the categories could not be read', async () => {
    donnees.useDonneesCollection.mockReturnValue({ ...donnees.useDonneesCollection(), entityTypes: [], typesLus: false })
    show()
    expect(await screen.findByText('Notes indisponibles')).toBeInTheDocument()
    expect(screen.queryByText("Rien à noter pour l'instant")).not.toBeInTheDocument()
  })

  it('keeps the review and who reads it when the rating moves, and gives the old one back', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Monster, noté 9' }))
    // Written on the phone since this page was opened.
    server = server.map((e) => (e.id === 'm' ? { ...e, comment: 'Relu deux fois' } : e))
    const bar = screen.getByRole('region', { name: 'Note de Monster' })
    expect(within(bar).getByRole('button', { name: '9' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(bar).getByRole('button', { name: '8' }))

    expect(api.updateExperience).toHaveBeenCalledExactlyOnceWith('m', { rating: 8, comment: 'Relu deux fois', shared: true })
    expect(await screen.findByRole('button', { name: 'Monster, noté 8' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /^Note de/ })).not.toBeInTheDocument()

    // Open again: the bar follows the board, it does not keep the rating it opened with.
    await userEvent.click(screen.getByRole('button', { name: 'Monster, noté 8' }))
    await toast.mock.lastCall![1].onAction()
    expect(server.find((e) => e.id === 'm')).toMatchObject({ rating: 9, comment: 'Relu deux fois' })
    const reopened = within(screen.getByRole('region', { name: 'Note de Monster' }))
    await waitFor(() => expect(reopened.getByRole('button', { name: '9' })).toHaveAttribute('aria-pressed', 'true'))
  })

  it('records one reading for a work never noted, and removes it on "Annuler"', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Berserk, à noter' }))
    await userEvent.keyboard('{Control>}7{/Control}')
    expect(api.recordExperience).not.toHaveBeenCalled()
    // 0 is the tenth key of the row.
    await userEvent.keyboard('0')
    expect(api.recordExperience).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ entityId: 'berserk', experienceType: 'READ', rating: 10 }))
    expect(await screen.findByRole('button', { name: 'Berserk, noté 10' })).toBeInTheDocument()

    await toast.mock.lastCall![1].onAction()
    expect(api.deleteExperience).toHaveBeenCalledExactlyOnceWith('new-berserk')
    expect(await screen.findByRole('button', { name: 'Berserk, à noter' })).toBeInTheDocument()
  })

  it('keeps a review written since when the rating is given back', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Berserk, à noter' }))
    await userEvent.keyboard('7')
    await screen.findByRole('button', { name: 'Berserk, noté 7' })
    server = server.map((e) => (e.id === 'new-berserk' ? { ...e, comment: 'Immense' } : e))

    await toast.mock.lastCall![1].onAction()
    expect(api.deleteExperience).not.toHaveBeenCalled()
    expect(server.find((e) => e.id === 'new-berserk')).toMatchObject({ rating: null, comment: 'Immense' })
  })

  it('takes nothing back when the rating was changed elsewhere since', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Berserk, à noter' }))
    await userEvent.keyboard('7')
    await screen.findByRole('button', { name: 'Berserk, noté 7' })
    server = server.map((e) => (e.id === 'new-berserk' ? { ...e, rating: 9 } : e))

    await expect(toast.mock.lastCall![1].onAction()).rejects.toThrow('la note a changé entre-temps')
    expect(server.find((e) => e.id === 'new-berserk')).toMatchObject({ rating: 9 })
  })

  it('records one experience when the same cover is chosen again during the save', async () => {
    let answer = () => {}
    api.recordExperience.mockImplementation(
      (body) => new Promise((resolve) => (answer = () => resolve(experience('new', body.entityId, body)))),
    )
    show()
    const cover = await screen.findByRole('button', { name: 'Berserk, à noter' })
    await userEvent.click(cover)
    await userEvent.keyboard('8')
    await waitFor(() => expect(api.recordExperience).toHaveBeenCalledTimes(1))
    await userEvent.click(cover)
    await userEvent.keyboard('7')
    answer()
    await waitFor(() => expect(screen.queryByRole('region', { name: /^Note de/ })).not.toBeInTheDocument())
    expect(api.recordExperience).toHaveBeenCalledTimes(1)
  })

  it('rates in a row, and skips no work when a key is pressed twice', async () => {
    let answer = () => {}
    api.recordExperience.mockImplementation(
      (body) => new Promise((resolve) => (answer = () => resolve(experience('new', body.entityId, body)))),
    )
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Noter à la suite' }))
    expect(screen.getByRole('region', { name: 'Note de Berserk' })).toBeInTheDocument()
    await userEvent.keyboard('88')
    await waitFor(() => expect(api.recordExperience).toHaveBeenCalledTimes(1))
    answer()
    expect(await screen.findByRole('region', { name: 'Note de Vagabond' })).toBeInTheDocument()
    expect(api.recordExperience).toHaveBeenCalledTimes(1)
  })

  it('asks no rating in a category that keeps no experience', async () => {
    cleanup()
    donnees.useDonneesCollection.mockReturnValue({
      ...donnees.useDonneesCollection(),
      entityTypes: [{ ...MANGA, allowedExperienceTypes: [] }],
    })
    show()
    expect(await screen.findByRole('listitem', { name: 'Noté 10' })).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: 'À noter' })).not.toBeInTheDocument()
  })
})
