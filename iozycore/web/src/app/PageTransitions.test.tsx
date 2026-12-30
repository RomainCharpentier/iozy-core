import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { setMouvement } from '@/common/lib/motion'
import { PageTransitions } from './PageTransitions'

/** The old page is gone once its animation ends: here, when the test says so. */
let exit: { onfinish: (() => void) | null; cancel: () => void } | null = null
const oldPageGone = () => act(() => exit!.onfinish!())

function Second() {
  const navigate = useNavigate()
  return <main data-grille=""><button onClick={() => navigate(-1)}>Retour</button></main>
}

function open() {
  render(
    <MemoryRouter>
      <PageTransitions>
        <Routes>
          <Route path="/" element={<main data-grille=""><Link to="/second">Suite</Link></main>} />
          <Route path="/second" element={<Second />} />
        </Routes>
      </PageTransitions>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  Element.prototype.animate = vi.fn(() => (exit = { onfinish: null, cancel: vi.fn() })) as unknown as Element['animate']
})

afterEach(() => {
  cleanup()
  exit = null
  setMouvement('system')
  Reflect.deleteProperty(Element.prototype, 'animate')
})

describe('PageTransitions', () => {
  it('keeps the old page until it has left, then shows the new one', () => {
    open()
    act(() => screen.getByText('Suite').click())
    expect(screen.getByText('Suite')).toBeInTheDocument()
    oldPageGone()
    expect(screen.getByText('Retour')).toBeInTheDocument()
  })

  it('goes back at once: the browser restores the scroll itself', () => {
    open()
    act(() => screen.getByText('Suite').click())
    oldPageGone()
    act(() => screen.getByText('Retour').click())
    expect(screen.getByText('Suite')).toBeInTheDocument()
  })

  it('changes page at once when the settings ask for less motion', () => {
    setMouvement('reduced')
    open()
    act(() => screen.getByText('Suite').click())
    expect(screen.getByText('Retour')).toBeInTheDocument()
    expect(Element.prototype.animate).not.toHaveBeenCalled()
  })
})
