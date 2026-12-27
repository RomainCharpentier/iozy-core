import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EditionStatusRow } from './EditionStatusRow'

const api = vi.hoisted(() => ({ searchEditionsForSeries: vi.fn() }))
vi.mock('@/common/api/purchaseAnalysis', () => api)

function Row() {
  const [value, setValue] = useState('')
  const [series, setSeries] = useState('Monster')
  return (
    <>
      <EditionStatusRow seriesTitle={series} value={value} onChange={setValue} />
      <button
        onClick={() => {
          setSeries('Pluto')
          setValue('')
        }}
      >
        Autre série
      </button>
    </>
  )
}

function open() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Row />
    </QueryClientProvider>,
  )
}

describe('the edition of a lot', () => {
  it('stays open while its name is typed, and closes on Enter', async () => {
    api.searchEditionsForSeries.mockResolvedValue([])
    open()

    await userEvent.click(await screen.findByRole('button', { name: /Préciser/ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Édition de Monster' }), 'Perfect Edition')
    expect(screen.getByRole('textbox', { name: 'Édition de Monster' })).toHaveValue('Perfect Edition')

    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Perfect Edition')).toBeInTheDocument()
  })

  it('lets the only known edition be replaced by another one', async () => {
    api.searchEditionsForSeries.mockResolvedValue([{ id: 'e1', editionName: 'Deluxe', totalVolumes: 18 }])
    open()

    await userEvent.click(await screen.findByRole('button', { name: /Modifier/ }))
    const field = screen.getByRole('textbox', { name: 'Édition de Monster' })
    await userEvent.clear(field)
    await userEvent.type(field, 'Big')
    expect(field).toHaveValue('Big')
  })

  it('closes for the next series, and adopts its only edition', async () => {
    api.searchEditionsForSeries.mockImplementation(async (title: string) =>
      title === 'Pluto' ? [{ id: 'e2', editionName: 'Standard', totalVolumes: 8 }] : [],
    )
    open()
    await userEvent.click(await screen.findByRole('button', { name: /Préciser/ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Édition de Monster' }), 'Perfect')

    await userEvent.click(screen.getByRole('button', { name: 'Autre série' }))
    expect(await screen.findByText('Standard')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('never says that no edition is known when the search failed', async () => {
    api.searchEditionsForSeries.mockRejectedValue(new Error('panne'))
    open()

    await userEvent.click(await screen.findByRole('button', { name: /Préciser/ }))
    expect(screen.queryByText(/Aucune édition connue/)).not.toBeInTheDocument()
    expect(screen.getByText('Éditions indisponibles pour le moment.')).toBeInTheDocument()
  })
})
