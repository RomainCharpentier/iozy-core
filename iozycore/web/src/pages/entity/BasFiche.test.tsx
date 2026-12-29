/**
 * <b>Tags are set by an administrator only.</b> "Ajouter un tag" was offered to
 * every account and opened a panel with nothing to do in it.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { TagDto } from '@/common/types/api'
import { beforeEach, expect, it, vi } from 'vitest'
import { BasFiche } from './BasFiche'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

beforeEach(() => auth.useAuth.mockReturnValue({ compte: { admin: false } }))

const SEINEN = { id: 't1', label: 'seinen' } as TagDto

function show(tagIds: string[] = []) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BasFiche entityId="e1" experiences={[]} typesDExperience={['READ']} variants={[]} tagIds={tagIds} tags={[SEINEN]} />
    </QueryClientProvider>,
  )
}

it('shows the tags of the work to an ordinary account, without a way to add one', () => {
  show(['t1'])
  expect(screen.getByText('seinen')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ajouter un tag' })).not.toBeInTheDocument()
})

it('shows no empty Tags part to an ordinary account', () => {
  show()
  expect(screen.queryByText('Tags')).not.toBeInTheDocument()
})

it('lets an administrator add a tag', () => {
  auth.useAuth.mockReturnValue({ compte: { admin: true } })
  show()
  expect(screen.getByRole('button', { name: 'Ajouter un tag' })).toBeInTheDocument()
})
