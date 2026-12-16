import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'

const home = vi.hoisted(() => ({ useAccueil: vi.fn() }))
vi.mock('./useAccueil', () => home)
vi.mock('./DemandesAmis', () => ({ DemandesAmis: () => null }))
vi.mock('./FilAmis', () => ({ FilAmis: () => <section aria-label="Chez tes amis" /> }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ compte: null }) }))
vi.mock('@/common/components/pleinCadre/usePleinCadre', () => ({ usePleinCadre: () => undefined }))

const thing = (titre: string) => ({ cle: titre, titre, sousTitre: '', couverture: null, entityTypeId: null, lien: '/entity/a' })

function open(over: object) {
  home.useAccueil.mockReturnValue({
    accueil: { scenes: [], aPrendre: [thing('Monster, tome 10')], idees: [], collection: [], possedees: 1 },
    types: [],
    total: null,
    ideesEnCours: false,
    ideesSansIA: false,
    ideesAbsentes: null,
    ideesEnEchec: false,
    ...over,
  })
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('keeps no empty band for ideas that will not come, but still says why', () => {
  open({ ideesAbsentes: 'L’IA ne répond pas.', ideesEnEchec: true })
  expect(screen.queryByRole('region', { name: 'Des idées' })).not.toBeInTheDocument()
  expect(screen.getByText(/L’IA ne répond pas\./)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument()
})

it('keeps the place of the ideas while they are searched', () => {
  open({ ideesEnCours: true })
  expect(screen.getByRole('region', { name: 'Des idées' })).toHaveTextContent('Recherche d’idées…')
})

it('says when the ideas come without the AI', () => {
  const ideas = { scenes: [], aPrendre: [], idees: [thing('Pluto')], collection: [], possedees: 1 }
  const first = open({ accueil: ideas })
  expect(screen.getByRole('region', { name: 'Des idées' })).not.toHaveTextContent('sans IA')
  first.unmount()

  open({ accueil: ideas, ideesSansIA: true })
  expect(screen.getByRole('region', { name: 'Des idées' })).toHaveTextContent('sans IA')
})

it('never mixes what is mine, what is of my friends, and the ideas', () => {
  open({ accueil: { scenes: [], aPrendre: [thing('Monster, tome 10')], idees: [thing('Pluto')], collection: [thing('Berserk')], possedees: 1 } })
  const bands = screen.getAllByRole('region').map((region) => region.getAttribute('aria-label'))
  expect(bands).toEqual(['Ton accueil', 'Des idées', 'À prendre', 'Ta collection', 'Chez tes amis'])
})

it('folds a part, and finds it folded at the next visit', () => {
  const first = open({})
  fireEvent.click(screen.getByRole('button', { name: 'À prendre' }))
  expect(screen.queryByRole('link', { name: /Monster/ })).not.toBeInTheDocument()
  first.unmount()

  open({})
  const title = screen.getByRole('button', { name: 'À prendre' })
  expect(title).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(title)
  expect(screen.getByRole('link', { name: /Monster/ })).toBeInTheDocument()
})
