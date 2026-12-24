import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { BarreDuHaut } from './BarreDuHaut'

vi.mock('@/common/hooks/useAuth', () => ({ useAuth: () => ({ estInvite: true }) }))
vi.mock('./GlobalShortcuts', () => ({ GlobalShortcuts: () => null }))

it('gives a visitor a plain search: no empty navigation, nothing about adding', () => {
  render(<BarreDuHaut />, { wrapper: MemoryRouter })
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(screen.getByRole('searchbox', { name: 'Chercher' })).toBeInTheDocument()
})
