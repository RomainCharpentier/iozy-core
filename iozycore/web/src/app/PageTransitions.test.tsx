import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { PageTransitions } from './PageTransitions'

/** The browser calls back once it has the picture of the old page: here, when the test says so. */
let takePicture: (() => Promise<void>) | null = null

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
  Element.prototype.getAnimations = () => []
  document.startViewTransition = vi.fn((callback: () => Promise<void>) => {
    takePicture = callback
    return { ready: Promise.resolve(), finished: new Promise(() => {}) }
  }) as unknown as typeof document.startViewTransition
})

afterEach(() => {
  cleanup()
  takePicture = null
  Reflect.deleteProperty(document, 'startViewTransition')
  Reflect.deleteProperty(Element.prototype, 'getAnimations')
})

describe('PageTransitions', () => {
  it('keeps the old page until its picture is taken, then shows the new one', async () => {
    open()
    act(() => screen.getByText('Suite').click())
    expect(screen.getByText('Suite')).toBeInTheDocument()
    await act(() => takePicture!())
    expect(screen.getByText('Retour')).toBeInTheDocument()
  })

  it('goes back at once: the browser restores the scroll itself', async () => {
    open()
    act(() => screen.getByText('Suite').click())
    await act(() => takePicture!())
    act(() => screen.getByText('Retour').click())
    expect(screen.getByText('Suite')).toBeInTheDocument()
    expect(document.startViewTransition).toHaveBeenCalledTimes(1)
  })

  it('changes page at once in a browser without the API', () => {
    Reflect.deleteProperty(document, 'startViewTransition')
    open()
    act(() => screen.getByText('Suite').click())
    expect(screen.getByText('Retour')).toBeInTheDocument()
  })
})
