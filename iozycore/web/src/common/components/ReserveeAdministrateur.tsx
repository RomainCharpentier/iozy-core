import { Lock } from 'lucide-react'
import { EnTeteSection } from './EnTeteSection'
import { EtatVide } from './EtatVide'

/**
 * What a regular account sees on a screen of the shared catalog (categories,
 * reference editions) reached by its address.
 *
 * No link leads there for them: the screen still has to say why it stays
 * empty, rather than show buttons the server would refuse (403). The title
 * stays, so the tab keeps its name (useDocumentTitle reads the h1).
 */
export function ReserveeAdministrateur({ titre }: { titre: string }) {
  return (
    <div className="flex flex-col gap-5">
      <EnTeteSection niveau={1} titre={titre} />
      <EtatVide
        icone={Lock}
        titre="Réservé à l’administrateur"
        detail="Cet écran règle le catalogue partagé par tous les comptes. Seul un administrateur de l’instance peut le modifier."
      />
    </div>
  )
}
