/**
 * <b>The Classement view of Collection.</b> The flat block counts what is left
 * to rank, and the rank bar saves exactly one rank per choice: a letter typed
 * with Ctrl, or twice while saving, must not rank another work.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { AplatClassement, CategoriesClassement } from './AfficheClassement'
import { ClassementCollection } from './ClassementCollection'

const tierLists = vi.hoisted(() => ({
  createTierList: vi.fn(),
  getGeneralBoard: vi.fn(),
  listTierLists: vi.fn(),
  setGeneralRank: vi.fn(),
}))
vi.mock('@/common/api/tierLists', () => tierLists)
const entityTypes = vi.hoisted(() => ({ listEntityTypes: vi.fn() }))
vi.mock('@/common/api/entityTypes', () => entityTypes)

const MANGA = typeDeCollection('MANGA', 'Manga')
const JEU = typeDeCollection('VIDEO_GAME', 'Jeu vidéo')
const oeuvre = (entityId: string, title: string, rank: string | null = null) => ({ entityId, title, coverImageUrl: null, rank })

beforeEach(() => {
  vi.resetAllMocks()
  entityTypes.listEntityTypes.mockResolvedValue([MANGA, JEU])
  tierLists.listTierLists.mockResolvedValue([])
  tierLists.getGeneralBoard.mockImplementation((id: string) =>
    Promise.resolve(
      id === MANGA.id
        ? { ranked: { S: [oeuvre('e0', 'Monster', 'S')] }, unranked: [oeuvre('e1', 'Berserk'), oeuvre('e2', 'Vagabond')] }
        : { ranked: { A: [oeuvre('e3', 'Hades', 'A')] }, unranked: [] },
    ),
  )
  show()
})

function show() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/collection?vue=classement']}>
        <AplatClassement />
        <CategoriesClassement />
        <ClassementCollection />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('the Classement view', () => {
  it('counts what is left to rank in the chosen category, and says so in a word when nothing is', async () => {
    expect(await screen.findByText('titres à classer')).toBeInTheDocument()
    expect(screen.getByText('1 classé sur 3')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Jeu vidéo/ }))

    expect(screen.getByRole('heading', { name: 'Classement · Jeu vidéo' })).toBeInTheDocument()
    expect(screen.getByText('Tout est classé.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hades, rang A' })).toBeInTheDocument()
  })

  it('ranks the chosen cover with a letter, never with a shortcut of the browser', async () => {
    tierLists.setGeneralRank.mockResolvedValue({})
    await userEvent.click(await screen.findByRole('button', { name: 'Berserk, non classée' }))

    await userEvent.keyboard('{Control>}a{/Control}')
    expect(tierLists.setGeneralRank).not.toHaveBeenCalled()

    await userEvent.keyboard('a')
    expect(tierLists.setGeneralRank).toHaveBeenCalledExactlyOnceWith('e1', 'A')
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Rang de Berserk' })).not.toBeInTheDocument())
  })

  it('keeps the quick ranking open when a list that failed is read again', async () => {
    cleanup()
    tierLists.listTierLists.mockRejectedValue(new Error('Serveur injoignable'))
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Classer rapidement' }))
    // The rank refreshes every ranking, the failed list too: this one never answers.
    tierLists.listTierLists.mockReturnValue(new Promise(() => {}))
    tierLists.setGeneralRank.mockResolvedValue({})

    await userEvent.keyboard('s')

    expect(await screen.findByRole('region', { name: 'Rang de Vagabond' })).toBeInTheDocument()
  })

  it('keeps its place in the quick ranking when another cover is dropped on a row', async () => {
    tierLists.setGeneralRank.mockResolvedValue({})
    await userEvent.click(await screen.findByRole('button', { name: 'Classer rapidement' }))
    const row = screen.getByRole('button', { name: 'Monster, rang S' }).closest('li')!
    const reads = tierLists.getGeneralBoard.mock.calls.length

    fireEvent.dragStart(screen.getByRole('button', { name: 'Vagabond, non classée' }), { dataTransfer: { setData: () => {} } })
    fireEvent.drop(row)

    await waitFor(() => expect(tierLists.setGeneralRank).toHaveBeenCalledWith('e2', 'S'))
    await waitFor(() => expect(tierLists.getGeneralBoard.mock.calls.length).toBeGreaterThan(reads))
    expect(screen.getByRole('region', { name: 'Rang de Berserk' })).toBeInTheDocument()
    // The dropped one is ranked: it is not asked again.
    await userEvent.keyboard('a')
    await waitFor(() => expect(screen.queryByRole('region', { name: /^Rang de/ })).not.toBeInTheDocument())
  })

  it('skips no work of the quick ranking when a rank is pressed twice', async () => {
    let enregistrer = () => {}
    tierLists.setGeneralRank.mockReturnValue(new Promise<void>((resolve) => (enregistrer = resolve)))
    await userEvent.click(await screen.findByRole('button', { name: 'Classer rapidement' }))

    await userEvent.keyboard('ss')
    enregistrer()

    expect(await screen.findByRole('region', { name: 'Rang de Vagabond' })).toBeInTheDocument()
    expect(tierLists.setGeneralRank).toHaveBeenCalledTimes(1)
  })
})
