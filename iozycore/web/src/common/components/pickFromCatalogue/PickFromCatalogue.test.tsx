import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import { oeuvre, possession, tome, typeDeCollection } from '@/test/fixtures'
import { ToastProvider } from '@/common/components/Toast'
import { PickFromCatalogue } from './PickFromCatalogue'

const api = vi.hoisted(() => ({ searchEntities: vi.fn(), listAllOwnerships: vi.fn(), listEntityTypes: vi.fn(), ownWorks: vi.fn(), importerDepuisLEtagere: vi.fn() }))
vi.mock('@/common/api/entities', () => ({ searchEntities: api.searchEntities }))
vi.mock('@/common/api/ownerships', () => ({ listAllOwnerships: api.listAllOwnerships }))
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: api.listEntityTypes }))
vi.mock('@/common/api/works', () => ({ ownWorks: api.ownWorks }))
vi.mock('@/common/api/shelfImport', () => ({ importerDepuisLEtagere: api.importerDepuisLEtagere }))

beforeEach(() => {
  vi.resetAllMocks()
  api.listEntityTypes.mockResolvedValue([typeDeCollection('MANGA', 'Manga'), typeDeCollection('VIDEO_GAME', 'Jeu vidéo')])
  api.searchEntities.mockResolvedValue([
    oeuvre({ titre: 'Frieren', typeId: 'type-manga', tomes: [tome(1, { edition: 'Ki-oon' }), tome(3, { edition: 'Ki-oon' }), tome(9, { edition: 'Collector' })] }),
    oeuvre({ titre: 'Strong World', typeId: 'type-manga' }),
    oeuvre({ titre: 'Hades', typeId: 'type-video_game' }),
    oeuvre({ titre: 'Celeste', typeId: 'type-video_game' }),
  ])
  api.listAllOwnerships.mockResolvedValue([possession({ entityId: 'celeste' })])
  api.ownWorks.mockResolvedValue({ added: 1 })
  api.importerDepuisLEtagere.mockResolvedValue({ items: [], added: 2, alreadyOwned: 0, seriesCreated: 0 })
})

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastProvider>
        <PickFromCatalogue title="Déjà dans le catalogue" />
      </ToastProvider>
    </QueryClientProvider>,
  )
}

it('offers neither what I own nor a series without any known volume', async () => {
  open()
  expect(await screen.findByRole('button', { name: 'Hades' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Celeste' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Strong World' })).not.toBeInTheDocument()
})

it('writes nothing before "Je les ai", then adds the works ticked', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Hades' }))
  expect(api.ownWorks).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Je les ai' }))
  await waitFor(() => expect(api.ownWorks).toHaveBeenCalledWith(['hades']))
  expect(api.importerDepuisLEtagere).not.toHaveBeenCalled()
  expect(await screen.findByText('1 objet dans ta collection')).toBeInTheDocument()
})

it('asks which volumes of a series, in its main edition, past the last known one', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Frieren' }))
  fireEvent.click(screen.getByRole('button', { name: 'Quels tomes ?' }))
  expect(screen.getByRole('button', { name: 'Je les ai' })).toBeDisabled()
  const series = within(screen.getByRole('region', { name: 'Frieren' }))
  expect(series.getByText('0 sur 3 · Ki-oon')).toBeInTheDocument()

  fireEvent.change(series.getByLabelText('Jusqu’au tome'), { target: { value: '4' } })
  expect(series.getByText('4 sur 4 · Ki-oon')).toBeInTheDocument()
  fireEvent.click(series.getByRole('button', { name: 'Tome 2' }))
  fireEvent.click(series.getByRole('button', { name: 'Tome 3' }))
  fireEvent.click(screen.getByRole('button', { name: 'Je les ai' }))

  await waitFor(() =>
    expect(api.importerDepuisLEtagere).toHaveBeenCalledWith([
      { seriesTitle: 'Frieren', volumeNumber: 1, edition: 'Ki-oon' },
      { seriesTitle: 'Frieren', volumeNumber: 4, edition: 'Ki-oon' },
    ]),
  )
  expect(api.ownWorks).not.toHaveBeenCalled()
})

it('says which series was left aside', async () => {
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Frieren' }))
  fireEvent.click(screen.getByRole('button', { name: 'Hades' }))
  fireEvent.click(screen.getByRole('button', { name: 'Quels tomes ?' }))
  fireEvent.click(screen.getByRole('button', { name: 'Je les ai' }))
  expect(await screen.findByText('1 objet dans ta collection · sans tome, pas ajouté : Frieren')).toBeInTheDocument()
})

it('keeps the selection when the server refuses', async () => {
  api.ownWorks.mockRejectedValue(new Error('Œuvre introuvable.'))
  open()
  fireEvent.click(await screen.findByRole('button', { name: 'Hades' }))
  fireEvent.click(screen.getByRole('button', { name: 'Je les ai' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Œuvre introuvable.')
  expect(screen.getByRole('button', { name: 'Hades' })).toHaveAttribute('aria-pressed', 'true')
})
