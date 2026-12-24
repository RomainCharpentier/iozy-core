/** A rating is given, never made up; a comment opens to friends only when asked. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import type { ExperienceResponse } from '@/common/types/api'
import { ExperiencesSection } from './ExperiencesSection'

const api = vi.hoisted(() => ({ recordExperience: vi.fn(), updateExperience: vi.fn(), deleteExperience: vi.fn() }))
vi.mock('@/common/api/experiences', () => api)
const friends = vi.hoisted(() => ({ getFriends: vi.fn(), addFriend: vi.fn(), removeFriend: vi.fn() }))
vi.mock('@/common/api/friends', () => friends)

beforeEach(() => {
  vi.clearAllMocks()
  api.recordExperience.mockResolvedValue({})
  api.updateExperience.mockResolvedValue({})
  friends.getFriends.mockResolvedValue({ friends: [{ pseudo: 'lea', avatarVersion: null }], received: [], sent: [] })
})

function show(experiences: ExperienceResponse[] = []) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExperiencesSection entityId="e1" experiences={experiences} allowedExperienceTypes={['ABANDONED', 'IN_PROGRESS', 'READ']} />
    </QueryClientProvider>,
  )
}

it('records an experience without a rating unless one is given', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ entityId: 'e1', experienceType: 'READ', rating: undefined })
})

it('dates it of the day here, also just after midnight', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 24, 0, 30) })
  try {
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ occurredAt: '2026-12-24' })
  } finally {
    vi.useRealTimers()
  }
})

it('records the rating once it is given', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
  await userEvent.click(screen.getByRole('button', { name: '9' }))
  // Chosen again, it goes away; another one replaces it.
  await userEvent.click(screen.getByRole('button', { name: '9' }))
  expect(screen.queryByRole('button', { pressed: true, name: '9' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: '8' }))
  await userEvent.click(screen.getByRole('button', { name: '7' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ rating: 7 })
})

it('keeps what was typed when the form is closed by mistake', async () => {
  show()
  const toggle = screen.getByRole('button', { name: 'Ajouter une expérience' })
  await userEvent.click(toggle)
  await userEvent.type(screen.getByPlaceholderText('Commentaire (optionnel)'), 'Relu')
  await userEvent.click(toggle)
  expect(screen.queryByPlaceholderText('Commentaire (optionnel)')).toBeNull()
  await userEvent.click(toggle)
  expect(screen.getByPlaceholderText('Commentaire (optionnel)')).toHaveValue('Relu')
})

it('opens a comment to friends only when asked, and only once there is a comment', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une expérience' }))
  await waitFor(() => expect(friends.getFriends).toHaveBeenCalled())
  expect(screen.queryByRole('checkbox', { name: /à mes amis/ })).toBeNull()
  await userEvent.type(screen.getByPlaceholderText('Commentaire (optionnel)'), 'Relu')
  const open = await screen.findByRole('checkbox', { name: 'Montrer le commentaire à mes amis' })
  expect(open).not.toBeChecked()
  await userEvent.click(open)
  // The rating goes with the comment, and the label says so.
  await userEvent.click(screen.getByRole('button', { name: '7' }))
  expect(screen.getByRole('checkbox', { name: 'Montrer la note et le commentaire à mes amis' })).toBeChecked()
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.recordExperience.mock.calls[0][0]).toMatchObject({ comment: 'Relu', rating: 7, shared: true })
})

it('lets an open comment be closed, even without a friend left', async () => {
  friends.getFriends.mockResolvedValue({ friends: [], received: [], sent: [] })
  show([{ id: 'x1', entityId: 'e1', variantId: null, experienceType: 'READ', occurredAt: '2026-01-02', rating: null, comment: 'Relu', shared: true }])
  expect(screen.getByRole('img', { name: 'Visible par mes amis' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /^Actions sur l'expérience/ }))
  await userEvent.click(screen.getByRole('button', { name: /Modifier/ }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Montrer le commentaire à mes amis' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.updateExperience).toHaveBeenCalledWith('x1', { rating: null, comment: 'Relu', shared: false })
})
