/**
 * <b>Two scales, and a door that is only offered to whoever can open it.</b>
 *
 * <p>This screen was long a catch-all: the collection categories,
 * the import, the data export and - recently - the accounts, all in the
 * same flat list. It now carries two named sections, and the
 * distinction is not cosmetic: <b>Ma collection</b> describes its content,
 * <b>Cette instance</b> describes the machine. An entry put on the wrong side
 * breaks nothing - it just makes the screen unreadable again.
 *
 * <p>Hiding "Comptes" does not <b>protect</b> anything: the server answers 403 on
 * all `/api/admin/**`, whatever the screen. What is at stake here is something else
 * - offering someone a link that will only lead to an error makes them
 * believe in a right they do not have, then leaves them wondering what
 * broke. And the opposite error - the link missing for an administrator - makes
 * the screen unfindable except by typing the URL.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { AdministrationPage } from './AdministrationPage'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock('@/common/hooks/useAuth', () => auth)

const apiAdmin = vi.hoisted(() => ({ readBackupStatus: vi.fn(), readInstanceHealth: vi.fn() }))
vi.mock('@/common/api/admin', () => apiAdmin)
vi.mock('@/common/api/toCheck', () => ({
  listWorksToCheck: () => Promise.resolve([{ id: 'a' }, { id: 'b' }]),
  readCatalogueCheck: () =>
    Promise.resolve([
      {
        entityTypeId: 't1',
        works: 2,
        answers: [
          { question: 'IDENTITY', asked: 2, weak: [] },
          { question: 'FRENCH_TITLE', asked: 2, weak: [{ id: 'w1', title: 'Ticket to Ride', frenchTitle: 'Les Aventuriers du Rail' }] },
        ],
      },
    ]),
}))
vi.mock('@/common/api/entityTypes', () => ({ listEntityTypes: () => Promise.resolve([{ id: 't1', label: 'Jeux de société' }]) }))

function enrobage({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  // Like the dev and test stacks: no backup folder is set.
  apiAdmin.readBackupStatus.mockResolvedValue({
    configured: false,
    readable: false,
    lastSuccess: null,
    lastSizeBytes: null,
    kept: 0,
    oldest: null,
  })
  apiAdmin.readInstanceHealth.mockResolvedValue({
    version: '1.3.1',
    releases: null,
    accounts: 3,
    covers: { bytes: 0 },
    sources: [{ name: 'IGDB', problem: 'KEY_MISSING' }],
  })
})

function ecranPour(admin: boolean | null) {
  auth.useAuth.mockReturnValue({
    compte: admin === null ? null : { id: 'u1', email: 'moi@example.com', pseudo: 'moi', admin },
  })
  render(<AdministrationPage />, { wrapper: enrobage })
}

/** A named section, to check what it contains - and nothing else. */
function section(titre: string) {
  return screen.getByRole('region', { name: titre })
}

describe('"Ma collection"', () => {
  it('only groups what DESCRIBES the collection', () => {
    ecranPour(true)

    const maCollection = section('Ma collection')
    expect(within(maCollection).getByRole('link', { name: /Catégories/ })).toBeInTheDocument()
    expect(within(maCollection).getByRole('link', { name: /Éditions de référence/ })).toBeInTheDocument()
    expect(within(maCollection).getByRole('link', { name: /Tags/ })).toBeInTheDocument()
    expect(within(maCollection).getAllByRole('link')).toHaveLength(5)
  })

  it('counts the solid works and opens the ones that are not', async () => {
    ecranPour(true)

    const games = within(await screen.findByRole('region', { name: 'Jeux de société' }))
    expect(games.getByRole('button', { name: /Identité 2 \/ 2/ })).toBeDisabled()
    fireEvent.click(games.getByRole('button', { name: /Titre français 1 \/ 2/ }))
    expect(games.getByRole('link', { name: /Ticket to Ride.*Les Aventuriers du Rail/ })).toHaveAttribute('href', '/entity/w1')
  })

  it('no longer contains the export, which belongs to the account', () => {
    // It lived here, next to the categories, as if taking one's collection away
    // were technical configuration. It is in Paramètres ▸ Mon compte.
    ecranPour(true)

    expect(screen.queryByText(/Télécharger en JSON/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Télécharger en CSV/)).not.toBeInTheDocument()
  })

  it('no longer contains the BGG import, which ADDS to the collection', () => {
    // Getting one's games from BoardGameGeek is the same intention as typing
    // a title or scanning a barcode, with a third source. It is
    // Rechercher, not administration.
    ecranPour(true)

    expect(screen.queryByRole('link', { name: /Importer depuis BGG/ })).not.toBeInTheDocument()
  })
})

describe('"Cette instance"', () => {
  it('exists for an administrator: the backup, then the accounts', async () => {
    ecranPour(true)

    const instance = section('Cette instance')
    // No backup folder here: the card says so, it never makes up a date.
    expect(await within(instance).findByText('Aucune sauvegarde réglée ici')).toBeInTheDocument()
    expect(within(instance).getByRole('link', { name: /Comptes/ })).toHaveAttribute(
      'href',
      '/administration/comptes',
    )
    // The content of the collection has nothing to do on that scale.
    expect(within(instance).queryByRole('link', { name: /Catégories/ })).not.toBeInTheDocument()
  })

  it('says each state with a word, and one unreadable line hides no other', async () => {
    ecranPour(true)

    const state = within(await screen.findByRole('list', { name: 'État de l’installation' }))
    const line = (label: string) => state.getByText(label).closest('li')
    expect(line('Mise à jour des sorties')).toHaveTextContent('En panne')
    expect(line('Nombre de comptes')).toHaveTextContent('Bien')
    expect(line('IGDB')).toHaveTextContent('Inactive')
  })

  it('keeps the backup when the state of the instance cannot be read', async () => {
    apiAdmin.readInstanceHealth.mockRejectedValue(new Error('down'))
    ecranPour(true)

    expect(await screen.findByText('Illisible')).toBeInTheDocument()
    expect(await screen.findByText('Aucune sauvegarde réglée ici')).toBeInTheDocument()
  })

  it('does not exist at all for an ordinary account', () => {
    ecranPour(false)

    expect(screen.queryByRole('region', { name: 'Cette instance' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Comptes/ })).not.toBeInTheDocument()
    // Nor the shared catalog: categories, editions and tags are set by an
    // administrator only. The screen says so instead of offering doors that 403.
    expect(screen.queryByRole('region', { name: 'Ma collection' })).not.toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(screen.getByText('Réservé à l’administrateur')).toBeInTheDocument()
    // Nor does it knock on the backup state, which the server would refuse.
    expect(apiAdmin.readBackupStatus).not.toHaveBeenCalled()
    expect(apiAdmin.readInstanceHealth).not.toHaveBeenCalled()
  })

  it('does not exist as long as we do not know yet who is here', () => {
    // The account arrives through a query: before its answer, offering nothing
    // is better than a link that appears and then disappears.
    ecranPour(null)

    expect(screen.queryByRole('region', { name: 'Cette instance' })).not.toBeInTheDocument()
  })
})
