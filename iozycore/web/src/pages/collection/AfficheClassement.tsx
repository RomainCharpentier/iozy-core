import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AplatChiffre } from '@/common/components/PageAffiche'
import { CreateTierListModal } from './CreateTierListModal'
import { useClassement } from './useClassement'

const LIGNE = 'flex min-h-11 w-full items-baseline gap-4 border-b border-ligneVerre py-3 text-left transition-colors'

/** The flat block of the Classement view (A-26): how many titles wait for a rating. */
export function AplatClassement() {
  const { choisi, chargement, pret } = useClassement()
  const notees = choisi?.notees ?? 0
  const reste = choisi?.aNoter.length ?? 0
  const total = notees + reste
  const s = (n: number) => (n > 1 ? 's' : '')
  return (
    <AplatChiffre
      titre={choisi ? `Classement · ${choisi.entityType.label}` : 'Classement'}
      chiffre={chargement ? '…' : pret ? reste : '–'}
      motSiZero={total > 0 ? 'Tout est noté.' : undefined}
      legende={
        chargement
          ? 'Chargement...'
          : !pret
            ? 'Notes indisponibles'
            : total === 0
              ? 'Aucun titre à noter'
              : reste === 0
                ? `${total} titre${s(total)} noté${s(total)}`
                : `titre${s(reste)} à noter`
      }
    >
      {reste > 0 && (
        <p className="text-secondaire font-medium opacity-80">
          {notees} noté{s(notees)} sur {total}
        </p>
      )}
    </AplatChiffre>
  )
}

/** The categories, each with what it has rated. */
export function CategoriesClassement() {
  const { univers, choisi, choisir } = useClassement()
  if (!choisi || univers.length < 2) return null
  return (
    <nav aria-label="Catégories à noter" className="flex flex-col border-t border-ligneVerre">
      {univers.map(({ entityType, notees, aNoter }) => {
        const courante = entityType.id === choisi.entityType.id
        return (
          <button
            key={entityType.id}
            type="button"
            aria-current={courante ? 'true' : undefined}
            onClick={() => choisir(entityType.id)}
            className={`${LIGNE} ${courante ? 'text-vive' : 'text-textPrimary hover:text-vive'}`}
          >
            <span className="text-section font-semibold">{entityType.label}</span>
            <span className="ml-auto text-secondaire text-textDim tabular-nums">
              {notees} / {notees + aNoter.length}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

/** The personal lists (R8), each on its own page: in the column of the desktop, under the board on a phone. */
export function ListesClassement({ className }: { className: string }) {
  const { choisi, listes, chargement } = useClassement()
  const [creation, setCreation] = useState(false)
  if (chargement) return null
  return (
    <section aria-label="Mes classements" className={`flex-col ${className}`}>
      <div className="flex items-center justify-between border-b border-ligneVerre">
        <h2 className="surtitre text-textDim">Mes classements</h2>
        <button
          type="button"
          onClick={() => setCreation(true)}
          aria-label="Nouveau classement"
          title="Nouveau classement"
          className="flex h-11 w-11 items-center justify-center rounded-full text-textPrimary hover:bg-rowHover"
        >
          <Plus size={18} />
        </button>
      </div>
      {listes.map((liste) => (
        <Link key={liste.id} to={`/tier-lists/${liste.id}`} className={`${LIGNE} text-textPrimary hover:text-vive`}>
          <span className="min-w-0 truncate text-corps font-semibold">{liste.name}</span>
          <span className="ml-auto shrink-0 text-secondaire text-textDim tabular-nums">
            {liste.rankedCount} / {liste.itemCount}
          </span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 self-center text-textDim" />
        </Link>
      ))}
      {/* A portal: the column is sticky, so a layer of its own, and the dialog would sit under the bars. */}
      {creation &&
        createPortal(
          <CreateTierListModal entityTypeId={choisi?.entityType.id ?? null} onClose={() => setCreation(false)} />,
          document.body,
        )}
    </section>
  )
}
