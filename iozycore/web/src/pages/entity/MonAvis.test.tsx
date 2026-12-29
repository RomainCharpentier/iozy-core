/** My rating and my review, on the page of a work: one click each, and never a second copy of the same one. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useQuery } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import { queryKeys } from '@/common/lib/queryKeys'
import type { ExperienceResponse } from '@/common/types/api'
import { MonAvis } from './MonAvis'

const api = vi.hoisted(() => ({ recordExperience: vi.fn(), updateExperience: vi.fn(), deleteExperience: vi.fn() }))
vi.mock('@/common/api/experiences', () => api)
vi.mock('@/common/hooks/useAmis', () => ({ useAmis: () => ({ amis: { data: { friends: [] } } }) }))
const toast = vi.hoisted(() => vi.fn())
vi.mock('@/common/lib/toast', () => ({ useToast: () => toast }))

function experience(patch: Partial<ExperienceResponse>): ExperienceResponse {
  return { id: 'x1', entityId: 'e1', variantId: null, experienceType: 'READ', occurredAt: '2026-01-02', rating: null, comment: null, shared: false, ...patch }
}

let server: ExperienceResponse[]
beforeEach(() => {
  toast.mockReset()
  api.recordExperience.mockReset().mockImplementation(async (body) => {
    const created = experience({ id: 'new', rating: null, comment: null, ...body })
    server = [...server, created]
    return created
  })
  api.deleteExperience.mockReset().mockImplementation(async (id) => {
    server = server.filter((e) => e.id !== id)
  })
  api.updateExperience.mockReset().mockImplementation(async (id, body) => {
    server = server.map((e) => (e.id === id ? { ...e, ...body } : e))
    return server.find((e) => e.id === id)
  })
})

function Page() {
  const { data } = useQuery({ queryKey: queryKeys.experiences('e1'), queryFn: async () => server })
  return data ? <MonAvis entityId="e1" types={['IN_PROGRESS', 'READ']} experiences={data} /> : null
}
async function show(experiences: ExperienceResponse[]) {
  server = experiences
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Page />
    </QueryClientProvider>,
  )
  return within(await screen.findByRole('group', { name: 'Ma note sur 10' }))
}

it('rates in one click, then corrects that same rating instead of adding another', async () => {
  const line = await show([])
  await userEvent.click(line.getByRole('button', { name: '8' }))
  expect(api.recordExperience).toHaveBeenCalledWith(expect.objectContaining({ entityId: 'e1', experienceType: 'READ', rating: 8 }))
  await waitFor(() => expect(line.getByRole('button', { name: '8' })).toHaveAttribute('aria-pressed', 'true'))

  await userEvent.click(line.getByRole('button', { name: '9' }))
  expect(api.recordExperience).toHaveBeenCalledTimes(1)
  expect(api.updateExperience).toHaveBeenCalledWith('new', { rating: 9, comment: null, shared: false })
})

it('keeps the review and who reads it when the rating changes', async () => {
  const line = await show([experience({ rating: 6, comment: 'Relu', shared: true })])
  await userEvent.click(line.getByRole('button', { name: '7' }))
  expect(api.updateExperience).toHaveBeenCalledWith('x1', { rating: 7, comment: 'Relu', shared: true })
})

it('takes the rating away on a second click, and gives it back', async () => {
  const line = await show([experience({ rating: 6 })])
  await userEvent.click(line.getByRole('button', { name: '6' }))
  expect(api.updateExperience).toHaveBeenCalledWith('x1', { rating: null, comment: null, shared: false })
  await waitFor(() => expect(toast).toHaveBeenCalled())
  await toast.mock.calls[0][1].onAction()
  expect(api.updateExperience).toHaveBeenLastCalledWith('x1', { rating: 6, comment: null, shared: false })
})

it('writes a review in place, and keeps the rating', async () => {
  await show([experience({ rating: 6 })])
  await userEvent.click(screen.getByRole('button', { name: 'Écrire un avis…' }))
  await userEvent.type(screen.getByRole('textbox', { name: 'Mon avis' }), 'Une merveille')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.updateExperience).toHaveBeenCalledWith('x1', { rating: 6, comment: 'Une merveille', shared: false })
  expect(await screen.findByText('Une merveille')).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).toBeNull()
})

it('speaks of the whole work, not of the rating of one volume', async () => {
  const line = await show([experience({ variantId: 'v3', rating: 10, occurredAt: '2026-05-01' }), experience({ id: 'x2', rating: 4 })])
  expect(line.getByRole('button', { name: '4' })).toHaveAttribute('aria-pressed', 'true')
})

it('gives a rating back to the reading it came from, never to an older one', async () => {
  const line = await show([
    experience({ id: 'june', occurredAt: '2026-06-01', rating: 8 }),
    experience({ id: 'january', occurredAt: '2026-01-01', rating: 6, comment: 'Bien', shared: true }),
  ])
  await userEvent.click(line.getByRole('button', { name: '8' }))
  // The older one shows now that the latest says nothing.
  expect(await screen.findByText('Bien')).toBeInTheDocument()
  await toast.mock.calls[0][1].onAction()
  expect(api.updateExperience).toHaveBeenLastCalledWith('june', { rating: 8, comment: null, shared: false })
})

it('stays on the same experience when another has the same date', async () => {
  const line = await show([experience({ id: 'a', rating: 7 }), experience({ id: 'b', rating: 9 })])
  await userEvent.click(line.getByRole('button', { name: '8' }))
  await waitFor(() => expect(api.updateExperience).toHaveBeenCalledWith('a', { rating: 8, comment: null, shared: false }))
  await waitFor(() => expect(line.getByRole('button', { name: '8' })).toHaveAttribute('aria-pressed', 'true'))
})

it('leaves nothing behind a rating given by mistake, and can still give it back', async () => {
  const line = await show([])
  await userEvent.click(line.getByRole('button', { name: '8' }))
  await waitFor(() => expect(line.getByRole('button', { name: '8' })).toHaveAttribute('aria-pressed', 'true'))
  await userEvent.click(line.getByRole('button', { name: '8' }))
  await waitFor(() => expect(toast).toHaveBeenCalled())
  expect(server).toEqual([])
  await toast.mock.calls[0][1].onAction()
  expect(server).toEqual([expect.objectContaining({ rating: 8 })])
})

it('gives the focus back once the review is closed', async () => {
  await show([])
  await userEvent.click(screen.getByRole('button', { name: 'Écrire un avis…' }))
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
  expect(screen.getByRole('button', { name: 'Écrire un avis…' })).toHaveFocus()
})
