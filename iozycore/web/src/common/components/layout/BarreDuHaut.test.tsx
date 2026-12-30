import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { BarreDuHaut } from './BarreDuHaut'

const auth = vi.hoisted(() => ({ estInvite: true }))
vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => auth }))
vi.mock('./GlobalShortcuts', () => ({ GlobalShortcuts: () => null }))
vi.mock('./Palette', () => ({ Palette: () => <div role="dialog" /> }))

function Address() {
  return <p data-address>{useLocation().pathname}</p>
}
function open(path: string, estInvite: boolean) {
  auth.estInvite = estInvite
  render(
    <MemoryRouter initialEntries={[path]}>
      <BarreDuHaut />
      <Address />
    </MemoryRouter>,
  )
}
const address = () => document.querySelector('[data-address]')?.textContent

it('gives a visitor a plain search: no empty navigation, nothing about adding', () => {
  open('/entity/1', true)
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('searchbox', { name: 'Chercher' }))
  expect(address()).toBe('/entity/1')
})

it.each([
  ['a click on the field', () => fireEvent.click(screen.getByRole('button', { name: 'Chercher ou ajouter' }))],
  ['Ctrl K', () => fireEvent.keyDown(window, { key: 'k', ctrlKey: true })],
])('opens the menu over the screen, never a page: %s', (_, ask) => {
  open('/collection', false)
  ask()
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(address()).toBe('/collection')
})

it('lets one type in the bar itself on the search page', () => {
  open('/add', false)
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
  expect(screen.getByRole('searchbox', { name: 'Chercher ou ajouter' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
