/** A typed work meets its source: the choice is the user's, and what they typed stays. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { EntityResponse } from '@/common/types/api'
import { ChecklistSection } from './ChecklistSection'
import { LinkToSource } from './LinkToSource'

const entities = vi.hoisted(() => ({ mergeEntityAttributes: vi.fn(), addChecklist: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
const metadata = vi.hoisted(() => ({ rechercherOeuvrePossedee: vi.fn(), detailsOeuvre: vi.fn() }))
vi.mock('@/common/api/metadata', () => metadata)

function show(element: React.ReactNode) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{element}</QueryClientProvider>)
}

it('fills only the empty fields from the candidate one picks', async () => {
  const work = { id: 'w1', entityTypeId: 't1', title: 'Discovery', attributes: { publisher: 'Chez moi' }, champsSaisis: ['publisher'], variants: [] }
  metadata.rechercherOeuvrePossedee.mockResolvedValue([
    { source: 'BNF', externalId: 'cb1', title: 'Discovery', imageUrl: null, attributes: { bnfId: 'cb1', publisher: 'Virgin', author: 'Daft Punk' } },
    { source: 'OPEN_LIBRARY', externalId: 'x', title: 'Sans identifiant', imageUrl: null, attributes: {} },
  ])
  metadata.detailsOeuvre.mockResolvedValue({})
  entities.mergeEntityAttributes.mockResolvedValue({})
  show(<LinkToSource work={work as unknown as EntityResponse} />)
  expect(metadata.rechercherOeuvrePossedee).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Relier à une source' }))
  await userEvent.click(await screen.findByRole('button', { name: /Discovery/ }))

  await waitFor(() => expect(entities.mergeEntityAttributes).toHaveBeenCalledWith('w1', { bnfId: 'cb1', author: 'Daft Punk' }, 'source'))
  expect(screen.queryByText('Sans identifiant')).not.toBeInTheDocument()
})

it('brings a pasted list', async () => {
  entities.addChecklist.mockResolvedValue({ added: 2, completed: 0 })
  show(<ChecklistSection entityId="w1" />)
  await userEvent.click(screen.getByRole('button', { name: 'Liste à cocher' }))
  await userEvent.type(screen.getByRole('textbox'), '1. Marianne{Enter}2. Semeuse')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter 2 éléments' }))
  expect(entities.addChecklist).toHaveBeenCalledWith('w1', [{ number: 1, title: 'Marianne' }, { number: 2, title: 'Semeuse' }])
})
