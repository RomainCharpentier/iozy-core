import { Jaquette } from '@/common/components/Jaquette'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { libelleExperienceType } from '@/common/lib/experiences'
import { formaterDateCourte, formaterEuros } from '@/common/lib/formats'
import { formatReleaseDate, RELEASE_DATE_ATTRIBUTE_KEY } from '@/common/lib/releaseDate'
import type { ExperienceResponse, OwnershipResponse, UnitPriceDto, VariantDto } from '@/common/types/api'

/**
 * The page of one volume (owner, 2026-12-10), in a panel beside its series:
 * what it is, its two prices, and what the owner has of it. Read only: the
 * gestures stay on the shelf. A thing nobody knows is said, never guessed.
 */
export function ContenuTome({
  edition,
  variante,
  jaquetteSerie,
  prix,
  exemplaires,
  lectures,
  voulu,
  invite,
}: {
  /** `''` for the volumes without an edition. */
  edition: string
  /** Absent for a volume only deduced from the total: nothing is known of it yet. */
  variante?: VariantDto
  jaquetteSerie: string | null
  /** The two prices of one volume of this edition; absent when none is known. */
  prix?: UnitPriceDto
  /** The active copies of this volume. */
  exemplaires: OwnershipResponse[]
  lectures: ExperienceResponse[]
  voulu: boolean
  /** A visitor has no copy, no reading, no wish. */
  invite: boolean
}) {
  const jaquette = (variante && coverImageUrlFrom(variante.attributes)) ?? null
  const sortie = variante ? formatReleaseDate(variante.attributes[RELEASE_DATE_ATTRIBUTE_KEY]) : null
  const faits: [string, string][] = [
    ['Édition', edition || 'Non précisée'],
    ['Sortie', sortie ?? 'Date inconnue'],
    ['Prix neuf', prix?.newPrice != null ? formaterEuros(prix.newPrice) : 'Inconnu'],
    // A median of the listings seen: never exact.
    ['Prix d’occasion', prix?.usedPrice != null ? `≈ ${formaterEuros(prix.usedPrice)}` : 'Inconnu'],
  ]
  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-4">
        <Jaquette
          src={jaquette ?? jaquetteSerie}
          repli={null}
          className="aspect-[2/3] w-28 shrink-0 rounded-lg object-cover shadow-token-sm ring-1 ring-line"
        />
        <dl className="grid min-w-0 flex-1 grid-cols-1 content-start gap-y-3">
          {faits.map(([libelle, valeur]) => (
            <div key={libelle} className="min-w-0">
              <dt className="text-mention text-faint">{libelle}</dt>
              <dd className="font-display text-section font-semibold break-words text-textPrimary">{valeur}</dd>
            </div>
          ))}
        </dl>
      </div>
      {!invite && (
        <section aria-label="Mon exemplaire" className="flex flex-col gap-2 border-t border-ligneVerre pt-4">
          <h3 className="text-mention text-faint">Mon exemplaire</h3>
          {exemplaires.length === 0 ? (
            <p className="text-sm text-textDim">{voulu ? 'Pas encore à toi, il est dans tes envies.' : 'Pas dans ta collection.'}</p>
          ) : (
            exemplaires.map((exemplaire) => (
              <div key={exemplaire.id} className="text-sm text-textPrimary">
                <p>Dans ta collection depuis le {formaterDateCourte(exemplaire.acquiredAt)}</p>
                {exemplaire.purchasePrice != null && <p>Payé {formaterEuros(exemplaire.purchasePrice)}</p>}
                {exemplaire.note && <p className="text-textDim">{exemplaire.note}</p>}
              </div>
            ))
          )}
          {lectures.map((lecture) => (
            <p key={lecture.id} className="text-sm text-textPrimary">
              {libelleExperienceType(lecture.experienceType)} · {formaterDateCourte(lecture.occurredAt)}
              {lecture.rating != null && ` · ${lecture.rating}/10`}
              {lecture.comment && <span className="block text-textDim">{lecture.comment}</span>}
            </p>
          ))}
        </section>
      )}
    </div>
  )
}
