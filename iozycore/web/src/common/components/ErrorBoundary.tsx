import { Component, type ReactNode } from 'react'
import { EnTeteSection } from './EnTeteSection'

/**
 * Keeps a display error where it happened: without it, React removes the whole
 * app and leaves a blank page. `part` names one part of a screen, which fails
 * alone; without it, the boundary stands for the screen.
 *
 * Reloading is the only way out offered: the same data would fail again, and a
 * page file that a new version replaced can only be found by loading the app again.
 */
export class ErrorBoundary extends Component<{ part?: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    const { part } = this.props
    const reload = (
      <button type="button" onClick={() => window.location.reload()} className={part ? 'btn-discret' : 'btn-primaire'}>
        Recharger
      </button>
    )
    if (part) {
      return (
        <p role="alert" className="flex flex-wrap items-center gap-2 text-sm text-textDim">
          {part} · affichage impossible
          {reload}
        </p>
      )
    }
    const home = import.meta.env.BASE_URL
    return (
      <div role="alert" className="flex flex-col gap-5">
        <EnTeteSection niveau={1} titre="Cet écran n’a pas pu s’afficher" />
        <div className="flex flex-wrap gap-2">
          {reload}
          {window.location.pathname !== home && (
            // A plain link: the app starts again from nothing.
            <a href={home} className="btn-secondaire">
              Revenir à l’accueil
            </a>
          )}
        </div>
      </div>
    )
  }
}
