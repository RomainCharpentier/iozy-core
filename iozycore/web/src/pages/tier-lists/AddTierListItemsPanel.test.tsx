/** The candidates need two lists: when either fails, the panel says so instead of staying empty. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AddTierListItemsPanel } from './AddTierListItemsPanel'

const api = vi.hoisted(() => ({ searchEntities: vi.fn().mockResolvedValue([]), listAllOwnerships: vi.fn() }))
vi.mock('@/common/api/entities', () => ({ searchEntities: api.searchEntities }))
vi.mock('@/common/api/ownerships', () => ({ listAllOwnerships: api.listAllOwnerships }))
vi.mock('@/common/api/tierLists', () => ({ addTierListItems: vi.fn() }))

it('says when the owned works could not be read', async () => {
  api.listAllOwnerships.mockRejectedValue(new Error('Serveur injoignable'))
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AddTierListItemsPanel tierListId="t1" entityTypeId={null} alreadyAddedIds={new Set()} onClose={vi.fn()} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Serveur injoignable')).toBeInTheDocument()
})

it('keeps a square box square', async () => {
  api.searchEntities.mockResolvedValue([{ id: 'w', title: 'Wingspan', attributes: { coverImageUrl: 'https://covers.test/w.jpg' }, variants: [] }])
  api.listAllOwnerships.mockResolvedValue([{ id: 'o', entityId: 'w', variantId: null, status: 'OWNED' }])
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddTierListItemsPanel tierListId="t1" entityTypeId={null} alreadyAddedIds={new Set()} onClose={vi.fn()} />
    </QueryClientProvider>,
  )
  const image = (await screen.findByRole('button', { name: /Wingspan/ })).querySelector('img')!
  Object.defineProperties(image, { naturalWidth: { value: 500 }, naturalHeight: { value: 500 } })
  fireEvent.load(image)
  expect(image.parentElement!.style.aspectRatio).toMatch(/^1( \/ 1)?$/)
})
