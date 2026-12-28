/** The form opened with values: a saved analysis run again, or a listing shared by the phone. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PurchaseAnalysisPage } from './PurchaseAnalysisPage'
import { AnalysisHistoryDetailPage } from './history/AnalysisHistoryDetailPage'
import { prefillFromListing, prefillFromShare } from './listingPrefill'
import type { ListingDto, ListingPreviewDto } from '@/common/types/purchaseAnalysis'

const { api } = vi.hoisted(() => ({
  api: { analyzeListing: vi.fn(), getAnalysisById: vi.fn(), resolveListing: vi.fn() },
}))
vi.mock('@/common/api/purchaseAnalysis', () => api)
// Out of the subject: each one reads the server on its own.
vi.mock('./PurchaseAnalysisResultCard', () => ({
  PurchaseAnalysisResultCard: ({ onReset }: { onReset: () => void }) => <button onClick={onReset}>Nouvelle analyse</button>,
}))
vi.mock('./ListingDetectionPanel', () => ({ ListingDetectionPanel: () => null }))
vi.mock('./EditionStatusRow', () => ({
  EditionStatusRow: ({ value, onChange }: { value: string; onChange: (name: string) => void }) => (
    <button onClick={() => onChange('Perfect Edition')}>Édition : {value || 'aucune'}</button>
  ),
}))
vi.mock('./PreferencesSection', () => ({ PreferencesSection: () => null }))

const listing: ListingDto = {
  id: 'l-1',
  platform: 'LEBONCOIN',
  url: null,
  rawTitle: 'Pluto 7-8',
  description: 'Très bon état, non fumeur.',
  shippingKind: 'ESTIMATED',
  askingPrice: 12.5,
  shippingFee: 4,
  buyerProtectionFee: 0,
  condition: 'GOOD',
  conditionAppliesToContainer: true,
  items: [
    { series: { title: 'Pluto', knownEntityId: null }, editionNameRaw: 'Standard', includedVolumes: [8, 7], itemConditionOverride: null },
  ],
  photoUrls: ['https://images.test/1.jpg'],
  requestedAt: '2026-10-13T10:00:00Z',
}

function open(address: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[address]}>
        <Routes>
          <Route path="/purchase-analysis" element={<PurchaseAnalysisPage />} />
          <Route path="/purchase-analysis/history/:id" element={<AnalysisHistoryDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  api.analyzeListing.mockReturnValue(new Promise(() => {}))
  api.resolveListing.mockReturnValue(new Promise(() => {}))
})

describe('the edition', () => {
  it('leaves with its series: another one never keeps it', () => {
    open('/purchase-analysis')
    const series = screen.getByLabelText('Série')
    fireEvent.change(series, { target: { value: 'Monster' } })
    fireEvent.click(screen.getByRole('button', { name: 'Édition : aucune' }))
    expect(screen.getByRole('button', { name: 'Édition : Perfect Edition' })).toBeInTheDocument()

    fireEvent.change(series, { target: { value: 'Berserk' } })
    expect(screen.getByRole('button', { name: 'Édition : aucune' })).toBeInTheDocument()
  })
})

describe('running a saved analysis again', () => {
  it('sends every saved input again, once the user asks for it', async () => {
    api.getAnalysisById.mockResolvedValue({ id: 'a-1', requestedAt: listing.requestedAt, listing })
    open('/purchase-analysis/history/a-1')

    fireEvent.click(await screen.findByRole('link', { name: "Refaire l'analyse" }))
    const analyse = await screen.findByRole('button', { name: 'Analyser ce lot' })
    expect(api.analyzeListing).not.toHaveBeenCalled()
    fireEvent.click(analyse)

    await waitFor(() => expect(api.analyzeListing).toHaveBeenCalledOnce())
    expect(api.analyzeListing.mock.calls[0][0]).toEqual({
      platform: 'LEBONCOIN',
      url: undefined,
      rawTitle: 'Pluto 7-8',
      description: 'Très bon état, non fumeur.',
      askingPrice: 12.5,
      shippingFee: 4,
      shippingKind: 'ESTIMATED',
      buyerProtectionFee: undefined,
      condition: 'GOOD',
      conditionAppliesToContainer: true,
      items: [{ seriesTitle: 'Pluto', editionName: 'Standard', includedVolumes: [7, 8] }],
      photoUrls: ['https://images.test/1.jpg'],
      externalListingId: undefined,
    })
  })

  it('leaves an unknown shipping empty, and keeps a free one at zero', () => {
    expect(prefillFromListing({ ...listing, shippingKind: 'UNKNOWN', shippingFee: 0 }).shippingFee).toBe('')
    expect(prefillFromListing({ ...listing, shippingKind: 'FREE', shippingFee: 0 }).shippingFee).toBe('0')
  })
})

describe('a second listing', () => {
  const read = (id: string, patch: Partial<ListingPreviewDto>): ListingPreviewDto => ({
    status: 'SUCCESS', source: 'VINTED', url: null, externalId: id, title: null, description: null,
    price: null, currency: 'EUR', shippingFee: null, shippingKind: 'UNKNOWN', buyerProtectionFee: null,
    imageUrls: [], retrievedAt: null, retrievedFields: ['TITLE'], ...patch,
  })
  const paste = (link: string) => fireEvent.change(screen.getByLabelText(/Lien de l'annonce/), { target: { value: link } })
  const long = { timeout: 3000 }

  beforeEach(() => {
    api.resolveListing.mockImplementation((link: string) =>
      Promise.resolve(
        link.endsWith('/1')
          ? read('1', { title: 'Lot Pluto', price: 12, shippingFee: 3, shippingKind: 'FIXED' as never, imageUrls: ['https://images.test/pluto.jpg'] })
          : read('2', { title: 'Lot Monster', price: 20, imageUrls: ['https://images.test/monster.jpg'] }),
      ),
    )
  })

  async function analyse() {
    fireEvent.change(screen.getByLabelText('Série'), { target: { value: 'Monster' } })
    fireEvent.click(screen.getByRole('button', { name: /^Édition/ }))
    fireEvent.change(screen.getByLabelText(/^Tomes/), { target: { value: '1' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Analyser ce lot' }))
    await waitFor(() => expect(api.analyzeListing).toHaveBeenCalled())
    return api.analyzeListing.mock.lastCall![0]
  }

  it('takes the place of the first one, price and photos included', async () => {
    open('/purchase-analysis')
    paste('https://www.vinted.fr/items/1')
    expect(await screen.findByRole('heading', { name: 'Lot Pluto' }, long)).toBeInTheDocument()
    paste('https://www.vinted.fr/items/2')
    expect(await screen.findByRole('heading', { name: 'Lot Monster' }, long)).toBeInTheDocument()

    expect(await analyse()).toMatchObject({
      rawTitle: 'Lot Monster', shippingFee: undefined, shippingKind: 'UNKNOWN',
      photoUrls: ['https://images.test/monster.jpg'], externalListingId: '2',
    })
  })

  it('is not the same listing under its short address: read once, and kept', async () => {
    api.resolveListing.mockResolvedValueOnce(read('1', { title: 'Lot Pluto', price: 12, url: 'https://www.vinted.fr/items/1-pluto' }))
    open('/purchase-analysis')
    paste('https://www.vinted.fr/items/1?ref=mail')
    await screen.findByRole('heading', { name: 'Lot Pluto' }, long)
    expect(screen.getByLabelText(/Lien de l'annonce/)).toHaveValue('https://www.vinted.fr/items/1-pluto')
    await new Promise((done) => setTimeout(done, 900))

    expect(api.resolveListing).toHaveBeenCalledOnce()
  })

  it('gives the first one back when its link is pasted again', async () => {
    open('/purchase-analysis')
    paste('https://www.vinted.fr/items/1')
    await screen.findByRole('heading', { name: 'Lot Pluto' }, long)
    paste('https://www.vinted.fr/items/2')
    await screen.findByRole('heading', { name: 'Lot Monster' }, long)
    paste('https://www.vinted.fr/items/1')
    expect(await screen.findByRole('heading', { name: 'Lot Pluto' }, long)).toBeInTheDocument()
  })

  it('starts from nothing after "Nouvelle analyse"', async () => {
    api.analyzeListing.mockResolvedValueOnce({})
    api.getAnalysisById.mockResolvedValue({ id: 'a-1', requestedAt: listing.requestedAt, listing })
    open('/purchase-analysis/history/a-1')
    fireEvent.click(await screen.findByRole('link', { name: "Refaire l'analyse" }))
    fireEvent.click(await screen.findByRole('button', { name: 'Analyser ce lot' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Nouvelle analyse' }))
    paste('https://www.vinted.fr/items/2')
    await screen.findByRole('heading', { name: 'Lot Monster' }, long)

    expect(await analyse()).toMatchObject({
      platform: 'VINTED', condition: 'VERY_GOOD', conditionAppliesToContainer: false, askingPrice: 20,
    })
  })
})

describe('a listing shared by the phone', () => {
  const share = (params: Record<string, string>) => prefillFromShare(new URLSearchParams(params))

  it('finds the link inside the text', () => {
    expect(share({ text: 'Regarde cet article : https://www.vinted.fr/items/12-pluto?ref=a.' })).toMatchObject({
      url: 'https://www.vinted.fr/items/12-pluto?ref=a',
      description: 'Regarde cet article :',
    })
  })

  it('keeps no link that is not http or https', () => {
    expect(share({ url: 'javascript:alert(1)', text: 'data:text/html,x' }).url).toBeUndefined()
  })

  it('reads the listing, whose title replaces the words of the share, and analyses nothing by itself', async () => {
    const preview: ListingPreviewDto = {
      status: 'PARTIAL', source: 'VINTED', url: null, externalId: null, title: 'Lot Pluto 7 et 8', description: null,
      price: 12, currency: 'EUR', shippingFee: null, shippingKind: 'UNKNOWN', buyerProtectionFee: null,
      imageUrls: [], retrievedAt: null, retrievedFields: ['TITLE', 'PRICE'],
    }
    api.resolveListing.mockResolvedValue(preview)
    open(`/purchase-analysis?${new URLSearchParams({ title: 'Vinted', text: 'https://www.vinted.fr/items/12' })}`)

    expect(screen.getByLabelText(/Lien de l'annonce/)).toHaveValue('https://www.vinted.fr/items/12')
    expect(screen.getByRole('heading', { name: 'Vinted' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Lot Pluto 7 et 8' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText(/saisies ont été conservées/)).not.toBeInTheDocument()
    expect(api.analyzeListing).not.toHaveBeenCalled()
  })
})
