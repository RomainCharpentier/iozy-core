import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Search, SearchX, X } from 'lucide-react'
import { EtatVide } from '@/common/components/EtatVide'

/**
 * The field that filters the collection while typing (A-26.3).
 *
 * The text lives in the address, so that coming back from a detail page finds it
 * again. The router applies an address late (a transition), and a controlled field
 * would lose keystrokes: the field keeps its own text, and only follows the address
 * when nobody is typing in it.
 */
export function ChampFiltre({ texte, onTexte }: { texte: string; onTexte: (texte: string) => void }) {
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (champ.current && champ.current !== document.activeElement) champ.current.value = texte
  }, [texte])

  const effacer = () => {
    if (champ.current) champ.current.value = ''
    onTexte('')
    champ.current?.focus()
  }

  return (
    <div role="search" className="iozy-recherche h-15.5! w-full! min-w-0 max-w-[38.75rem] bg-surface pl-5!">
      <Search size={20} aria-hidden="true" className="shrink-0" />
      <input
        ref={champ}
        type="text"
        defaultValue={texte}
        onChange={(event) => onTexte(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') effacer()
        }}
        placeholder="Un titre, un auteur"
        className="text-xl!"
        aria-label="Filtrer ma collection"
        autoComplete="off"
        spellCheck={false}
      />
      {texte !== '' && (
        <button
          type="button"
          onClick={effacer}
          aria-label="Effacer le filtre"
          title="Effacer le filtre"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}

/** The same text, looked for beyond my collection. */
export function ChercherAilleurs({ texte, className }: { texte: string; className: string }) {
  return (
    <Link to={`/add?q=${encodeURIComponent(texte)}`} className={className}>
      <Search size={16} aria-hidden="true" />
      Chercher « {texte} » ailleurs
    </Link>
  )
}

/** Nothing under this text: look for it elsewhere, with the text already typed. */
export function RienPourCeTexte({ texte }: { texte: string }) {
  return <EtatVide icone={SearchX} titre={`Rien pour « ${texte} ».`} action={<ChercherAilleurs texte={texte} className="btn-primaire" />} />
}
