/** <b>A relationship shows on both works</b>: the one it is added from, and the one it points to. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import { RelationshipsSection } from './RelationshipsSection'
import { RelationshipRow } from './RelationshipRow'

const entities = vi.hoisted(() => ({ searchEntities: vi.fn(), getEntity: vi.fn() }))
vi.mock('@/common/api/entities', () => entities)
const relationships = vi.hoisted(() => ({ createRelationship: vi.fn(), deleteRelationship: vi.fn(), updateRelationshipType: vi.fn() }))
vi.mock('@/common/api/relationships', () => relationships)

/** The other work, already read: its page shows the same relationship the other way round. */
function open(page: ReactNode, otherSide: readonly unknown[]) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(otherSide, [])
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  )
  return () => queryClient.getQueryState(otherSide)?.isInvalidated
}

it('refreshes the other work when a relationship is added', async () => {
  entities.searchEntities.mockResolvedValue([{ id: 'film', title: 'Akira, le film' }])
  relationships.createRelationship.mockResolvedValue(undefined)
  const refreshed = open(<RelationshipsSection entityId="manga" relationshipsFrom={[]} relationshipsTo={[]} />, queryKeys.relationships.to('film'))

  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une relation' }))
  await userEvent.type(screen.getByPlaceholderText('Chercher une entité à lier...'), 'Akira')
  await userEvent.click(await screen.findByRole('button', { name: 'Akira, le film' }))
  await userEvent.click(screen.getByRole('button', { name: 'Créer' }))

  await waitFor(() => expect(refreshed()).toBe(true))
})

it('refreshes the other work when a relationship is removed', async () => {
  entities.getEntity.mockResolvedValue({ id: 'film', title: 'Akira, le film', attributes: {} })
  relationships.deleteRelationship.mockResolvedValue(undefined)
  const relationship = { id: 'r1', sourceEntityId: 'manga', targetEntityId: 'film', relationshipType: 'ADAPTED_AS' }
  const refreshed = open(<RelationshipRow relationship={relationship as never} direction="outgoing" />, queryKeys.relationships.to('film'))

  await userEvent.click(screen.getByRole('button', { name: /^Actions sur la relation/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer cette relation' }))

  await waitFor(() => expect(refreshed()).toBe(true))
})
