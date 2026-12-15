import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ListFilter, Search, SearchX, X } from 'lucide-react'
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
    <div role="search" className="iozy-verre iozy-recherche" style={{ width: '100%' }}>
      <ListFilter size={18} aria-hidden="true" className="shrink-0" />
      <input
        ref={champ}
        type="text"
        defaultValue={texte}
        onChange={(event) => onTexte(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') effacer()
        }}
        placeholder="Filtrer ma collection"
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

/** Nothing under this text: look for it elsewhere, with the text already typed. */
export function RienPourCeTexte({ texte }: { texte: string }) {
  return (
    <EtatVide
      icone={SearchX}
      titre={`Rien pour « ${texte} ».`}
      action={
        <Link to={`/add?q=${encodeURIComponent(texte)}`} className="btn-primaire">
          <Search size={16} aria-hidden="true" />
          Chercher « {texte} » ailleurs
        </Link>
      }
    />
  )
}
