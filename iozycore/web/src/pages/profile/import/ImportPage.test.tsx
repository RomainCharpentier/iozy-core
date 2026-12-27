import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ImportPage } from './ImportPage'

const api = vi.hoisted(() => ({ analyserImport: vi.fn(), appliquerImport: vi.fn() }))
vi.mock('@/common/api/importation', () => api)

const report = (created: number, ignored: number) => ({
  applique: false,
  sections: [{ cle: 'ownerships', libelle: 'Collection', crees: created, rattaches: 0, ignores: ignored }],
  remarques: [],
  remarquesNonListees: 0,
})

async function choose(text: string) {
  const field = screen.getByLabelText(/Fichier d’export/)
  await userEvent.upload(field, new File([text], 'collection.json', { type: 'application/json' }))
  return field
}

beforeEach(() => {
  vi.clearAllMocks()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ImportPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
})

it('can read the same file again once it is corrected', async () => {
  const field = await choose('{ broken')

  expect(await screen.findByText(/n’est pas du JSON lisible/)).toBeInTheDocument()
  // A browser says nothing when the file it already holds is chosen again.
  expect(field).toHaveValue('')
})

it('counts one or several objects in plain French', async () => {
  api.analyserImport.mockResolvedValueOnce(report(1, 0)).mockResolvedValueOnce(report(3, 2))

  await choose('{}')
  expect(await screen.findByText('1 élément serait ajouté.')).toBeInTheDocument()
  await choose('{}')
  expect(await screen.findByText('3 éléments seraient ajoutés, 2 ignorés : le détail est en dessous.')).toBeInTheDocument()
})
