/** The list shows the icon and the colour of each category, the ones the rest of the app shows. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { deleteEntityType } from '@/common/api/entityTypes'
import { ApiError } from '@/common/api/client'
import { EntityTypesPage } from './EntityTypesPage'

vi.mock('@/common/api/entityTypes', () => ({
  deleteEntityType: vi.fn(),
  listEntityTypes: vi.fn().mockResolvedValue([
    { id: '1', code: 'BOARD_GAME', label: 'Jeu de société', sources: [], colorKey: null, iconKey: null, aspectKey: null },
    { id: '2', code: 'VINYL', label: 'Vinyle', sources: [], colorKey: 'rose', iconKey: 'disc', aspectKey: 'carre' },
  ]),
}))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

it('draws the icon and the colour chosen for each category', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <EntityTypesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const icon = async (label: string) => (await screen.findByText(label)).closest('li')!.querySelector('svg')!
  expect(await icon('Jeu de société')).toHaveClass('lucide-grip')
  expect(await icon('Vinyle')).toHaveClass('lucide-disc-3')
  expect((await icon('Vinyle')).style.color).toBe('var(--color-universeRose)')
})

it('says why a category that comes with the app cannot be deleted', async () => {
  vi.mocked(deleteEntityType).mockRejectedValue(new ApiError(409, "Le type Jeu de société est fourni avec l'application : il ne peut pas être supprimé."))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <EntityTypesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await userEvent.click((await screen.findAllByRole('button', { name: /Supprimer/ }))[0])
  await userEvent.click(screen.getByRole('button', { name: 'Confirmer' }))
  expect(await screen.findByText(/fourni avec l'application/)).toBeInTheDocument()
})
