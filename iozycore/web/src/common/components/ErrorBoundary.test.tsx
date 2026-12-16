import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

function Broken(): never {
  throw new TypeError("Cannot read properties of undefined (reading 'length')")
}

describe('a display error', () => {
  // React writes the caught error to the console: expected here.
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => {
    vi.restoreAllMocks()
    window.history.replaceState(null, '', '/')
  })

  it('takes away the part that failed and leaves the rest of the screen', () => {
    render(
      <>
        <ErrorBoundary part="Ton année">
          <Broken />
        </ErrorBoundary>
        <p>Ta collection</p>
      </>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Ton année · affichage impossible')
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument()
    expect(screen.getByText('Ta collection')).toBeInTheDocument()
  })

  it('gives a way out of a screen that failed, without the technical message', () => {
    window.history.replaceState(null, '', '/collection')
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cet écran n’a pas pu s’afficher')
    expect(screen.getByRole('link', { name: 'Revenir à l’accueil' })).toHaveAttribute('href', '/')
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument()
  })

  it('does not offer the home page from the home page', () => {
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
