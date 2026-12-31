import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'

/**
 * Copies an address. Some browsers refuse the clipboard outside a secure
 * context: the address stays shown and selectable, and no copy is announced
 * that did not take place.
 */
export function BoutonCopier({ texte, libelle, copied = 'Adresse copiée', className = 'btn-secondaire', autoFocus }: { texte: string; libelle: string; copied?: string; className?: string; autoFocus?: boolean }) {
  const [copie, setCopie] = useState(false)
  useEffect(() => {
    if (!copie) return
    const minuterie = setTimeout(() => setCopie(false), 2000)
    return () => clearTimeout(minuterie)
  }, [copie])

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte)
      setCopie(true)
    } catch {
      setCopie(false)
    }
  }
  return (
    <button type="button" autoFocus={autoFocus} onClick={copier} className={className}>
      {copie ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span aria-live="polite">{copie ? copied : libelle}</span>
    </button>
  )
}
