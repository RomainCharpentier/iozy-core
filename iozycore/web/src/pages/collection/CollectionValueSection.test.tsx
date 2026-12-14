/**
 * <b>A type with no known price is not worth "0,00 €".</b> The line used to
 * read "Jeux vidéo : 0,00 € (0/1)": a real zero, to anyone who does not decode
 * the fraction.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CollectionValueSection } from './CollectionValueSection'

const insights = vi.hoisted(() => ({ getCollectionValue: vi.fn() }))
vi.mock('@/common/api/insights', () => insights)
const auth = vi.hoisted(() => ({ admin: false }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: auth.admin } }) }))

beforeEach(() => {
  auth.admin = false
})

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

function valeur(knownValue: number, priced: number, total: number, usedKnownValue = 0, usedPricedCount = 0) {
  return {
    totalKnownValue: knownValue,
    pricedOwnershipCount: priced,
    totalActiveOwnershipCount: total,
    usedKnownValue,
    usedPricedCount,
    byType: [{ entityTypeLabel: 'Manga', knownValue, pricedCount: priced, totalCount: total, usedKnownValue, usedPricedCount }],
  }
}

describe('a number says what it covers (A-28)', () => {
  it('shows in large type, with its sign and its coverage, a total that covers 80 % or more', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(1074, 132, 145))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText(/^≈ 1\s074,00\s€$/)).toBeInTheDocument()
    expect(screen.getByText('Prix connu pour 132 objets sur 145.')).toBeInTheDocument()
  })

  it('drops the sign when every object has a price', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(84, 6, 6))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText(/^84,00\s€$/)).toBeInTheDocument()
    expect(screen.getByText('Prix connu pour tes 6 objets.')).toBeInTheDocument()
  })

  it('turns a total that covers too little into a sentence', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(29.8, 2, 96))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText(/^Le prix neuf n’est connu que pour 2 de tes 96 objets : 29,80\s€ pour ceux-là\.$/)).toBeInTheDocument()
    expect(screen.queryByText(/^≈/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Renseigner les prix neufs' })).not.toBeInTheDocument()
  })

  it('never writes a zero: no price known is a sentence', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(0, 0, 12))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText('Aucun prix neuf connu pour tes 12 objets : pas de valeur à donner.')).toBeInTheDocument()
    expect(screen.getByText('Aucun prix d’occasion connu pour tes 12 objets : pas de valeur à donner.')).toBeInTheDocument()
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()
  })

  it('shows the second-hand value next to the new one, each with its own coverage', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(1074, 132, 145, 430, 120))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByRole('heading', { name: 'En neuf' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'En occasion' })).toBeInTheDocument()
    expect(screen.getByText(/^≈ 1\s074,00\s€$/)).toBeInTheDocument()
    expect(screen.getByText(/^≈ 430,00\s€$/)).toBeInTheDocument()
    expect(screen.getByText('Prix connu pour 120 objets sur 145.')).toBeInTheDocument()
  })

  it('turns a second-hand value that covers too little into a sentence', async () => {
    insights.getCollectionValue.mockResolvedValue(valeur(84, 6, 6, 9, 2))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText(/^Le prix d’occasion n’est connu que pour 2 de tes 6 objets : 9,00\s€ pour ceux-là\.$/)).toBeInTheDocument()
  })

  it('gives the administrator the way to complete the prices', async () => {
    auth.admin = true
    insights.getCollectionValue.mockResolvedValue(valeur(29.8, 2, 96))
    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByRole('link', { name: 'Renseigner les prix neufs' })).toHaveAttribute('href', '/editions')
  })
})

describe('the value by type', () => {
  it('says the price is unknown instead of showing zero', async () => {
    insights.getCollectionValue.mockResolvedValue({
      totalKnownValue: 42,
      pricedOwnershipCount: 6,
      totalActiveOwnershipCount: 7,
      usedKnownValue: 18,
      usedPricedCount: 6,
      byType: [
        { entityTypeLabel: 'Manga', knownValue: 42, pricedCount: 6, totalCount: 6, usedKnownValue: 18, usedPricedCount: 6 },
        { entityTypeLabel: 'Jeux vidéo', knownValue: 0, pricedCount: 0, totalCount: 1, usedKnownValue: 0, usedPricedCount: 0 },
      ],
    })

    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText('Jeux vidéo : neuf inconnu · occasion inconnu')).toBeInTheDocument()
    expect(screen.getByText('Manga : 42,00 € en neuf (6/6) · 18,00 € en occasion (6/6)')).toBeInTheDocument()
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument()
  })
})

describe('a failed value load', () => {
  it('shows the section with an error instead of leaving it out', async () => {
    insights.getCollectionValue.mockRejectedValue(new Error('Serveur injoignable'))

    render(<CollectionValueSection />, { wrapper: enrobage })

    expect(await screen.findByText('Valeur indisponible : Serveur injoignable')).toBeInTheDocument()
    expect(screen.getByText('Valeur de la collection')).toBeInTheDocument()
  })
})
