import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ChampRecherche } from './ChampRecherche'

vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ estInvite: false }) }))

function Around() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <ChampRecherche />
      <p data-address>{pathname + search}</p>
      <button type="button" onClick={() => navigate(-1)}>
        back
      </button>
      <button type="button" onClick={() => navigate('/entity/1')}>
        work
      </button>
    </>
  )
}
const address = () => document.querySelector('[data-address]')?.textContent
const field = () => screen.getByRole('searchbox', { name: 'Chercher ou ajouter' })
const open = (path: string) => render(<Around />, { wrapper: ({ children }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> })

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

it('searches once the typing pauses, and keeps the filters', () => {
  open('/add?type=t1')
  fireEvent.change(field(), { target: { value: 'ber' } })
  fireEvent.change(field(), { target: { value: 'berserk' } })
  expect(address()).toBe('/add?type=t1')
  act(() => void vi.advanceTimersByTime(400))
  expect(address()).toBe('/add?type=t1&q=berserk')
})

it('opens the page from anywhere, and one search is one step back', () => {
  open('/collection')
  for (const value of ['ber', 'berserk']) {
    fireEvent.change(field(), { target: { value } })
    act(() => void vi.advanceTimersByTime(400))
  }
  expect(address()).toBe('/add?q=berserk')
  fireEvent.click(screen.getByText('back'))
  expect(address()).toBe('/collection')
  expect(field()).toHaveValue('')
})

it('finds its text again when coming back from a work', () => {
  open('/add?q=berserk')
  fireEvent.click(screen.getByText('work'))
  expect(field()).toHaveValue('')
  fireEvent.click(screen.getByText('back'))
  expect(field()).toHaveValue('berserk')
})
