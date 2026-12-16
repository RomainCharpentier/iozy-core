import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Jaquette } from '@/common/components/Jaquette'
import { dateDeLaLigne } from '@/common/lib/groupesAAcheter'
import { nomJeLAi } from '@/common/lib/libellesAchat'
import { libelleMois } from '@/common/lib/releaseDate'
import type { ReleaseEntryDto, ToBuyLineDto } from '@/common/types/api'
import { cleDeSortie, estManquante, joursAvant, moisDansLaPhrase, nomCourt, nomCourtLigne, quandSort, type MoisDeSorties } from './releaseCalendar'

const RETOUR = { to: '/to-buy?vue=frise', libelle: 'Mes manques' }
const JOUR_COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' })
const MOIS_COURT = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' })

function enUtc(jour: string): Date {
  return new Date(`${jour}T00:00:00Z`)
}

/** "1er", "17", or a dash when only the month is known. */
function numeroDuJour(date: string, precision: 'DAY' | 'MONTH' | null): string {
  if (precision !== 'DAY' || date.length < 10) return '—'
  const jour = Number(date.slice(8, 10))
  return jour === 1 ? '1er' : String(jour)
}

/**
 * The calendar under the timeline (A-21, maquette `sorties.html`): first what
 * is out and not here yet - outlined, with "Je l'ai" - then the months, each
 * release with its day in big. Two columns on a computer, one on a phone.
 *
 * <p>A release of a month is a button that only chooses (the panel acts, lot
 * 251). "Je l'ai" on a release already out is the one gesture written here:
 * it is a button of its own, and its message offers "Annuler".
 */
export function CalendrierSorties({
  sortis,
  mois,
  aujourdHui,
  cleChoisie,
  onChoisir,
  onJeLAi,
  enCours,
}: {
  sortis: ToBuyLineDto[]
  mois: MoisDeSorties[]
  aujourdHui: string
  cleChoisie: string | null
  onChoisir: (entry: ReleaseEntryDto) => void
  /** Absent for a guest. */
  onJeLAi?: (ligne: ToBuyLineDto) => void
  enCours: boolean
}) {
  return (
    <div className="gap-14 lg:columns-2">
      {sortis.length > 0 && (
        <Bloc id="sortis-pas-chez-toi" titre="Sortis, pas encore chez toi">
          {sortis.map((ligne) => {
            const date = dateDeLaLigne(ligne)
            const precision = date && date.length >= 10 ? 'DAY' : 'MONTH'
            const jours = date && precision === 'DAY' ? -joursAvant(date, aujourdHui) : null
            const element = ligne.elements[0]
            return (
              <li key={`${ligne.entityId}:${element?.key ?? ''}`} className="grid grid-cols-[3.25rem_auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-line py-3">
                <Jour numero={date ? numeroDuJour(date, precision) : '—'} sous={date && precision === 'DAY' ? MOIS_COURT.format(enUtc(date)) : ''} />
                <span className="iozy-manque iozy-teinte block h-16 w-11 overflow-hidden rounded-md p-0.5">
                  <Jaquette
                    src={element?.coverImageUrl}
                    secours={ligne.coverImageUrl}
                    className="h-full w-full rounded-[3px] object-cover"
                    repli={<span className="block h-full w-full bg-surface2" />}
                  />
                </span>
                <span className="flex min-w-0 flex-col">
                  <Link to={`/entity/${ligne.entityId}`} state={{ retour: RETOUR }} className="truncate font-bold text-textPrimary hover:underline">
                    {nomCourtLigne(ligne)}
                  </Link>
                  <span className="text-secondaire text-textDim">
                    {jours !== null
                      ? jours <= 0
                        ? 'en boutique aujourd’hui'
                        : `en boutique depuis ${jours} jour${jours > 1 ? 's' : ''}`
                      : date
                        ? `sorti en ${moisDansLaPhrase(date)}`
                        : 'sorti'}
                  </span>
                </span>
                {onJeLAi && element && (
                  <button
                    type="button"
                    onClick={() => onJeLAi(ligne)}
                    disabled={enCours}
                    aria-label={nomJeLAi(ligne)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-lineStrong px-3.5 text-secondaire font-semibold text-textPrimary hover:bg-surface2 disabled:opacity-60"
                  >
                    <Check size={16} aria-hidden="true" />
                    Je l’ai
                  </button>
                )}
              </li>
            )
          })}
        </Bloc>
      )}

      {mois.map(({ mois: cle, entries }) => (
        <Bloc key={cle} titre={libelleMois(cle)}>
          {entries.map((entry) => {
            const auJour = entry.precision === 'DAY'
            const jours = auJour ? joursAvant(entry.date, aujourdHui) : null
            const choisie = cleDeSortie(entry) === cleChoisie
            return (
              <li key={cleDeSortie(entry)} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => onChoisir(entry)}
                  aria-pressed={choisie}
                  aria-label={`${nomCourt(entry)}, ${quandSort(entry, aujourdHui)}`}
                  className={`grid w-full grid-cols-[3.25rem_auto_minmax(0,1fr)] items-center gap-3 py-3 text-left hover:bg-surface2/60 ${choisie ? 'bg-surface2' : ''}`}
                >
                  <Jour numero={numeroDuJour(entry.date, entry.precision)} sous={auJour ? JOUR_COURT.format(enUtc(entry.date)) : ''} />
                  <span className={`block h-16 w-11 overflow-hidden rounded-md ${estManquante(entry) ? 'iozy-manque iozy-teinte p-0.5' : ''}`}>
                    <Jaquette
                      src={entry.coverImageUrl}
                      className="h-full w-full rounded-[3px] object-cover"
                      repli={<span className="block h-full w-full bg-surface2" />}
                    />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-bold text-textPrimary">{nomCourt(entry)}</span>
                    <span className="text-secondaire text-textDim">
                      {entry.relation === 'OWNED'
                        ? 'déjà chez toi'
                        : jours === null
                          ? 'l’éditeur n’a donné que le mois'
                          : jours <= 0
                            ? 'aujourd’hui'
                            : `dans ${jours} jour${jours > 1 ? 's' : ''}`}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </Bloc>
      ))}
    </div>
  )
}

function Bloc({ id, titre, children }: { id?: string; titre: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={titre} className="mb-10 break-inside-avoid scroll-mt-28">
      <h2 className="border-b border-lineStrong pb-2 font-display text-lg font-bold text-textPrimary">{titre}</h2>
      <ul>{children}</ul>
    </section>
  )
}

function Jour({ numero, sous }: { numero: string; sous: string }) {
  return (
    <span aria-hidden="true" className="flex flex-col text-xs leading-tight text-textDim">
      <b className="mb-0.5 font-display text-[1.75rem] leading-none font-bold tracking-[-0.03em] text-textPrimary tabular-nums">{numero}</b>
      {sous}
    </span>
  )
}
