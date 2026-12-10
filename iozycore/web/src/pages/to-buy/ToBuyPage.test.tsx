/**
 * <b>The "À acheter" page (lot 216), as it reads.</b>
 *
 * The network is simulated, the rest is real (QueryClient, router, toast
 * context). What is checked is the text on screen: the month spent, the
 * budget or its absence, the list, "Je l'ai" that answers at once and can
 * be undone, and the empty states.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { ToBuyPage } from './ToBuyPage'
import { ToastContext, type ToastAction } from '@/common/lib/toast'
import type { MonthSpendingDto, ToBuyLineDto } from '@/common/types/api'

const api = vi.hoisted(() => ({
  listToBuy: vi.fn(),
  fetchMonthSpending: vi.fn(),
  setBudget: vi.fn(),
  acquireElement: vi.fn(),
}))
const possessions = vi.hoisted(() => ({ deleteOwnership: vi.fn() }))
const envies = vi.hoisted(() => ({ addToWishlist: vi.fn() }))

vi.mock('@/common/api/purchases', () => api)
const analyse = vi.hoisted(() => ({ getNearCompleteSuggestions: vi.fn() }))
vi.mock('@/common/api/purchaseAnalysis', () => analyse)
vi.mock('@/common/api/ownerships', () => possessions)
vi.mock('@/common/api/wishlist', () => envies)
vi.mock('@/common/api/entityTypes', () => ({
  listEntityTypes: vi.fn().mockResolvedValue([
    { id: 'manga', label: 'Mangas' },
    { id: 'jeux', label: 'Jeux de société' },
  ]),
}))
const oeuvres = vi.hoisted(() => ({ listWorks: vi.fn(), fetchPocket: vi.fn(), setCollectorStatus: vi.fn() }))
vi.mock('@/common/api/works', () => oeuvres)
const auth = vi.hoisted(() => ({ estInvite: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ estInvite: auth.estInvite }) }))

const messages: { texte: string; action?: ToastAction }[] = []

function mois(patch: Partial<MonthSpendingDto> = {}): MonthSpendingDto {
  return { month: '2026-11', spent: 42.3, pricedCount: 3, unpricedCount: 0, monthlyBudget: 150, ...patch }
}

const FRIEREN: ToBuyLineDto = {
  entityId: 'frieren',
  entityTypeId: 'manga',
  title: 'Frieren',
  coverImageUrl: null,
  kind: 'COMPLETE',
  collectorStatus: 'ONGOING',
  releaseDate: null,
  releasePrecision: null,
  elements: [
    { key: 'volume-11', label: 'Tome 11', number: 11, coverImageUrl: null, state: 'MISSING', releaseDate: null },
    { key: 'volume-12', label: 'Tome 12', number: 12, coverImageUrl: null, state: 'MISSING', releaseDate: null },
  ],
}

const CATAN: ToBuyLineDto = {
  ...FRIEREN,
  entityId: 'catan',
  entityTypeId: 'jeux',
  title: 'Catan : Marins',
  kind: 'WISH',
  elements: [{ key: 'work', label: 'Catan : Marins', number: null, coverImageUrl: null, state: 'WANTED', releaseDate: null }],
}

function afficher(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  function Enrobage({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastContext.Provider value={(texte, action) => void messages.push({ texte, action })}>
          <MemoryRouter initialEntries={['/to-buy']}>{children}</MemoryRouter>
        </ToastContext.Provider>
      </QueryClientProvider>
    )
  }
  render(
    <Routes>
      <Route path="/to-buy" element={<ToBuyPage />}>
        <Route path="analyse" element={<h2>Analyser une annonce</h2>} />
      </Route>
    </Routes>,
    { wrapper: Enrobage },
  )
}

beforeEach(() => {
  messages.length = 0
  vi.clearAllMocks()
  api.listToBuy.mockResolvedValue([FRIEREN, CATAN])
  api.fetchMonthSpending.mockResolvedValue(mois())
  analyse.getNearCompleteSuggestions.mockResolvedValue([])
  oeuvres.listWorks.mockResolvedValue([])
  oeuvres.fetchPocket.mockResolvedValue([])
  auth.estInvite = false
})

describe('the to-buy page', () => {
  it('shows the month spent in a big number, and the budget with what is left', async () => {
    afficher()

    expect(await screen.findByRole('heading', { name: 'Dépensé en novembre' })).toBeInTheDocument()
    expect(screen.getByText(/^42,30\s€$/)).toBeInTheDocument()
    expect(screen.getByText('3 achats')).toBeInTheDocument()
    expect(screen.getByText(/42,30\s€ sur 150,00\s€/)).toBeInTheDocument()
    expect(screen.getByText(/Il te reste 107,70\s€/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /28 % du budget/ })).toBeInTheDocument()
  })

  it('shows no budget when there is none, and offers to set one', async () => {
    api.fetchMonthSpending.mockResolvedValue(mois({ monthlyBudget: null }))
    api.setBudget.mockResolvedValue({ monthlyBudget: 120 })
    afficher()

    expect(await screen.findByText('Pas de budget ce mois-ci.')).toBeInTheDocument()
    expect(screen.queryByText(/sur 150/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fixer un budget' }))
    await userEvent.type(screen.getByLabelText('Budget du mois (€)'), '120')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(api.setBudget).toHaveBeenCalledWith(120))
  })

  it('names the page "Mes manques" as its main heading', async () => {
    afficher()

    expect(await screen.findByRole('heading', { level: 1, name: 'Mes manques' })).toBeInTheDocument()
  })

  it('refuses a budget that rounds to zero cents', async () => {
    api.fetchMonthSpending.mockResolvedValue(mois({ monthlyBudget: null }))
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Fixer un budget' }))
    await userEvent.type(screen.getByLabelText('Budget du mois (€)'), '0,004')
    expect(screen.getByText('Un montant positif, jusqu’à 100 000 €.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
    expect(api.setBudget).not.toHaveBeenCalled()
  })

  it('moves the focus into the budget field, and back to its button on "Annuler"', async () => {
    api.fetchMonthSpending.mockResolvedValue(mois({ monthlyBudget: null }))
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Fixer un budget' }))
    expect(screen.getByLabelText('Budget du mois (€)')).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.getByRole('button', { name: 'Fixer un budget' })).toHaveFocus()
  })

  it('keeps the amount typed when the budget is refused', async () => {
    api.fetchMonthSpending.mockResolvedValue(mois({ monthlyBudget: null }))
    api.setBudget.mockRejectedValue(new Error('Le serveur ne répond pas'))
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Fixer un budget' }))
    await userEvent.type(screen.getByLabelText('Budget du mois (€)'), '120')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe("Impossible d'enregistrer le budget : Le serveur ne répond pas"))
    expect(screen.getByLabelText('Budget du mois (€)')).toHaveValue('120')
  })

  it('puts what to buy under its type: a series with a chip per missing element, a wish as one object', async () => {
    afficher()

    expect(await screen.findByRole('heading', { name: 'Mangas' })).toBeInTheDocument()
    expect(screen.getByText('2 tomes')).toBeInTheDocument()
    const manques = screen.getByRole('list', { name: 'Ce qui manque de Frieren' })
    expect(manques).toHaveTextContent('T. 11T. 12')
    expect(screen.getByRole('heading', { name: 'Jeux de société' })).toBeInTheDocument()
    expect(screen.getByText('1 objet')).toBeInTheDocument()
    expect(screen.getByText('Catan : Marins')).toBeInTheDocument()
    expect(screen.getByText('dans tes envies')).toBeInTheDocument()
  })

  it('chooses one element alone with its chip', async () => {
    api.acquireElement.mockResolvedValue({ ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false })
    afficher()

    await userEvent.click(await screen.findByRole('button', { name: 'Tome 12, Frieren' }))
    expect(screen.getByRole('button', { name: 'Tome 12, Frieren' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Ce que tu as choisi' })).toHaveTextContent('1 choisi')
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai' }))
    await waitFor(() => expect(api.acquireElement).toHaveBeenCalledWith('frieren', 'volume-12'))
    expect(api.acquireElement).toHaveBeenCalledTimes(1)
  })

  it('puts a volume out in the last weeks first, with its date', async () => {
    const hier = new Date(Date.now() - 86_400_000)
    const iso = `${hier.getFullYear()}-${String(hier.getMonth() + 1).padStart(2, '0')}-${String(hier.getDate()).padStart(2, '0')}`
    api.listToBuy.mockResolvedValue([{ ...FRIEREN, elements: [{ ...FRIEREN.elements[0], releaseDate: iso }] }])
    afficher()

    expect(await screen.findByText(/^sorti le \d+ \p{L}+$/u)).toBeInTheDocument()
  })

  it('says what the missing volumes cost, and "prix ?" when nothing is known', async () => {
    analyse.getNearCompleteSuggestions.mockResolvedValue([
      {
        entityId: 'frieren', seriesTitle: 'Frieren', editionName: 'Ki-oon', ownedCount: 10, totalVolumes: 12, missingCount: 2,
        missingVolumeNumbers: [11, 12], cataloguedMissingVolumeNumbers: [], estimatedCostToComplete: 15.9, costToCompleteBasis: 'OBSERVED_MARKET',
      },
    ])
    afficher()
    // The line and its type say the same sum; the wish has no price, and says so.
    expect(await screen.findByText(/^≈ 15,90\s€$/)).toBeInTheDocument()
    expect(screen.getByText(/^2 tomes · ≈ 15,90\s€$/)).toBeInTheDocument()
    expect(screen.getByText('prix ?')).toBeInTheDocument()
  })

  it('chooses lines, then "Je les ai" takes them at once, and "Annuler" undoes all', async () => {
    let repondre: (valeur: unknown) => void = () => {}
    api.acquireElement
      .mockResolvedValueOnce({ ownershipId: 'o1', entityId: 'frieren', variantId: null, wishRemoved: false })
      .mockReturnValueOnce(new Promise((r) => (repondre = r)))
    possessions.deleteOwnership.mockResolvedValue(undefined)
    envies.addToWishlist.mockResolvedValue({})
    afficher()

    // Choosing does nothing yet (A-22): the gesture is in the bar.
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Choisir Frieren, tome 11' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Choisir Catan : Marins' }))
    expect(api.acquireElement).not.toHaveBeenCalled()
    const barre = screen.getByRole('region', { name: 'Ce que tu as choisi' })
    expect(barre).toHaveTextContent('2 choisis')

    await userEvent.click(screen.getByRole('button', { name: 'Je les ai' }))
    // Before the server answers, both lines are gone, and the next volume shows.
    await waitFor(() => expect(screen.queryByText('Catan : Marins')).not.toBeInTheDocument())
    expect(screen.getByText('Frieren, tome 12')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Ce que tu as choisi' })).not.toBeInTheDocument()

    repondre({ ownershipId: 'o2', entityId: 'catan', variantId: null, wishRemoved: true })
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('2 ajouts dans ta collection'))
    messages.at(-1)!.action!.onAction()
    await waitFor(() => expect(envies.addToWishlist).toHaveBeenCalledWith({ entityId: 'catan' }))
    expect(possessions.deleteOwnership).toHaveBeenCalledWith('o1')
    expect(possessions.deleteOwnership).toHaveBeenCalledWith('o2')
  })

  it('empties the choice on Escape', async () => {
    afficher()

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Choisir Catan : Marins' }))
    expect(screen.getByRole('button', { name: 'Je l’ai' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('region', { name: 'Ce que tu as choisi' })).not.toBeInTheDocument()
  })

  it('puts the line back and says why when the server refuses', async () => {
    api.acquireElement.mockRejectedValue(new Error('Tu as déjà « Catan : Marins »'))
    afficher()

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Choisir Catan : Marins' }))
    await userEvent.click(screen.getByRole('button', { name: 'Je l’ai' }))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Impossible d\'ajouter Catan : Marins : Tu as déjà « Catan : Marins »'))
    expect(await screen.findByText('Catan : Marins')).toBeInTheDocument()
  })

  it('gives a guest no round to choose', async () => {
    auth.estInvite = true
    afficher()

    expect(await screen.findByText('Catan : Marins')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('folds the paused series at the bottom, and "Je reprends" brings one back', async () => {
    oeuvres.listWorks.mockResolvedValue([
      { entityId: 'opm', title: 'One Punch Man', coverImageUrl: null, collectorStatus: 'PAUSED', ownedCount: 20, totalCount: 30, missingCount: 10 },
    ])
    oeuvres.setCollectorStatus.mockResolvedValue({})
    afficher()

    expect(await screen.findByText('En pause · 1 série')).toBeInTheDocument()
    await userEvent.click(screen.getByText('En pause · 1 série'))
    await userEvent.click(screen.getByRole('button', { name: 'Je reprends One Punch Man' }))
    await waitFor(() => expect(oeuvres.setCollectorStatus).toHaveBeenCalledWith('opm', 'ONGOING'))
    await waitFor(() => expect(messages.at(-1)?.texte).toBe('Tu continues One Punch Man'))
  })

  it('says when there is nothing to buy and nothing bought', async () => {
    api.listToBuy.mockResolvedValue([])
    api.fetchMonthSpending.mockResolvedValue(mois({ spent: 0, pricedCount: 0, monthlyBudget: null }))
    afficher()

    expect(await screen.findByText('Rien à acheter pour l’instant.')).toBeInTheDocument()
    expect(await screen.findByText('Aucun achat noté ce mois-ci')).toBeInTheDocument()
    // A zero is never written in large type (A-28): the slot holds a word.
    expect(screen.getByText('Rien encore.')).toBeInTheDocument()
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()
  })

  it('opens the listing analysis in a side panel and closes it', async () => {
    afficher()

    await userEvent.click((await screen.findAllByRole('link', { name: /^Analyser une annonce/ }))[0])
    expect(await screen.findByRole('dialog', { name: 'Analyser une annonce' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fermer l’analyse' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
