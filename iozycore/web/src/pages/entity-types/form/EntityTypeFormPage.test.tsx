/** Each source of a category can be switched off; the others stay as they were. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { typeDeCollection } from '@/test/fixtures'
import { EntityTypeFormPage } from './EntityTypeFormPage'

const api = vi.hoisted(() => ({ listEntityTypes: vi.fn(), createEntityType: vi.fn(), updateEntityType: vi.fn(), listSourcesToTick: vi.fn() }))
vi.mock('@/common/api/entityTypes', () => api)
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: { admin: true } }) }))

it('sends the sources that are off, the one just switched and the one already off', async () => {
  const manga = {
    ...typeDeCollection('MANGA', 'Mangas'),
    sources: [
      { code: 'ANILIST', label: 'AniList', enabled: true },
      { code: 'JIKAN', label: 'Jikan', enabled: false },
      { code: 'BNF', label: 'BnF', enabled: true },
    ],
  }
  api.listEntityTypes.mockResolvedValue([manga])
  api.updateEntityType.mockResolvedValue(manga)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/types/${manga.id}/edit`]}>
        <Routes>
          <Route path="/types/:id/edit" element={<EntityTypeFormPage mode="edit" />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('switch', { name: 'Jikan' })).not.toBeChecked()
  await userEvent.click(screen.getByRole('switch', { name: 'BnF' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.updateEntityType).toHaveBeenCalledWith(manga.id, expect.objectContaining({ disabledSources: ['JIKAN', 'BNF'] }))
})

it('ticks the sources of a new category', async () => {
  api.listEntityTypes.mockResolvedValue([])
  api.listSourcesToTick.mockResolvedValue([{ code: 'BNF', label: 'BnF', enabled: false }])
  api.createEntityType.mockResolvedValue(typeDeCollection('FILMS', 'Films'))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <EntityTypeFormPage mode="create" />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await userEvent.type(await screen.findByLabelText(/^Nom/), 'Films')
  await userEvent.click(await screen.findByRole('switch', { name: 'BnF' }))
  await userEvent.click(screen.getByRole('button', { name: /Créer/ }))
  expect(api.createEntityType).toHaveBeenCalledWith(expect.objectContaining({ label: 'Films', enabledSources: ['BNF'] }))
})

it('reads and types an experience in French, and stores its code', async () => {
  const vinyl = { ...typeDeCollection('VINYL', 'Vinyles'), allowedExperienceTypes: ['LISTENED'] }
  api.listEntityTypes.mockResolvedValue([vinyl])
  api.updateEntityType.mockResolvedValue(vinyl)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/types/${vinyl.id}/edit`]}>
        <Routes>
          <Route path="/types/:id/edit" element={<EntityTypeFormPage mode="edit" />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('button', { name: 'Retirer Écouté' })).toBeInTheDocument()
  await userEvent.type(screen.getByRole('textbox', { name: 'Expériences' }), 'lu{Enter}')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.updateEntityType).toHaveBeenLastCalledWith(vinyl.id, expect.objectContaining({ allowedExperienceTypes: ['LISTENED', 'READ'] }))
})
