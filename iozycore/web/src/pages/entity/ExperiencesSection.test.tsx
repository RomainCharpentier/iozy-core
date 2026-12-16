/** A rating is given, never taken from a slider nobody touched. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { ExperiencesSection } from './ExperiencesSection'

const api = vi.hoisted(() => ({ recordExperience: vi.fn(), updateExperience: vi.fn(), deleteExperience: vi.fn() }))
vi.mock('@/common/api/experiences', () => api)

beforeEach(() => {
  vi.clearAllMocks()
  api.recordExperience.mockResolvedValue({})
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExperiencesSection entityId="e1" experiences={[]} allowedExperienceTypes={['IN_PROGRESS', 'READ']} />
    </QueryClientProvider>,
  )
})

it('records an experience without a rating unless one is given', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ entityId: 'e1', experienceType: 'IN_PROGRESS', rating: undefined })
})

it('records the rating once it is given', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Donner une note' }))
  expect(screen.getByRole('slider')).toHaveValue('7')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ rating: 7 })
})
