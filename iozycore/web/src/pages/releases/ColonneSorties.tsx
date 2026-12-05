import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ReleaseEntryDto, ToBuyLineDto } from '@/common/types/api'
import { titreDuJour } from '@/common/lib/releaseDate'
import { joursAvant, moisDansLaPhrase, nomCourt, nomCourtLigne, type ResumeSorties } from './releaseCalendar'

/**
 * The column of Sorties (A-21, maquette `sorties.html`): the next release in a
 * block of colour, with its days in big, then three lines - what is out and not
 * here yet, how many are announced and until when, which dates are still to be
 * given. A tap on the block or on a line chooses: it never writes.
 */
export function ColonneSorties({
  resume,
  sortis,
  aujourdHui,
  onChoisir,
  versLesSortis,
  pied,
}: {
  resume: ResumeSorties
  sortis: ToBuyLineDto[]
  aujourdHui: string
  onChoisir: (entry: ReleaseEntryDto) => void
  /** Brings the "Sortis, pas encore chez toi" group into view. */
  versLesSortis: () => void
  pied: ReactNode
}) {
  const { prochaine, annoncees, jusquA, aPreciser } = resume
  const jours = prochaine ? joursAvant(prochaine.date, aujourdHui) : null

  return (
    <section aria-labelledby="titre-sorties" className="flex flex-col lg:sticky lg:top-24 lg:self-start">
      {prochaine && jours !== null ? (
        <button
          type="button"
          onClick={() => onChoisir(prochaine)}
          className="flex flex-col bg-accent p-5 text-left text-accentInk transition-[filter] [container-type:inline-size] hover:brightness-105 lg:p-7"
        >
          <span className="text-[13px] font-bold tracking-[0.16em] uppercase">Prochaine sortie</span>
          <h1 id="titre-sorties" className="mt-3 font-display font-bold lg:mt-4">
            <span className="sr-only">
              {jours <= 0 ? `Sorties : ${nomCourt(prochaine)} sort aujourd’hui.` : `Sorties : ${jours} jour${jours > 1 ? 's' : ''} avant ${nomCourt(prochaine)}.`}
            </span>
            <span aria-hidden="true" className="block text-[clamp(3.5rem,22cqw,8rem)] leading-[0.8] tracking-[-0.06em] tabular-nums">
              {jours <= 0 ? 'Auj.' : jours}
            </span>
            <span aria-hidden="true" className="mt-3 block text-xl leading-tight tracking-[-0.02em] lg:mt-5">
              {jours <= 0 ? `${nomCourt(prochaine)} sort aujourd’hui.` : `jour${jours > 1 ? 's' : ''} avant ${nomCourt(prochaine)}.`}
            </span>
          </h1>
          <p className="mt-2 text-[15px] leading-snug font-medium">{titreDuJour(prochaine.date)}</p>
        </button>
      ) : (
        <div className="flex flex-col bg-accent p-5 text-accentInk lg:p-7">
          <span className="text-[13px] font-bold tracking-[0.16em] uppercase">Sorties</span>
          <h1 id="titre-sorties" className="mt-3 font-display text-5xl leading-[0.9] font-bold tracking-[-0.04em] lg:mt-4">
            {annoncees > 0 ? 'Dates à venir.' : 'À jour.'}
          </h1>
          <p className="mt-3 text-[15px] leading-snug font-medium">
            {annoncees > 0 ? 'L’éditeur n’a donné que le mois : pas encore de compte à rebours.' : 'Aucune sortie annoncée pour l’année qui vient.'}
          </p>
        </div>
      )}

      <ul className="mt-2">
        {sortis.length > 0 && (
          <Ligne
            grand={sortis.length}
            titre={sortis.length > 1 ? 'sorties pas encore chez toi' : 'sortie pas encore chez toi'}
            detail={sortis.map(nomCourtLigne).join(', ')}
            onClick={versLesSortis}
          />
        )}
        {annoncees > 0 && (
          <Ligne grand={annoncees} titre={annoncees > 1 ? 'annoncées' : 'annoncée'} detail={jusquA ? `jusqu’en ${jusquA}` : null} />
        )}
        {aPreciser.length > 0 && (
          <Ligne
            grand={aPreciser.length}
            titre={aPreciser.length > 1 ? 'dates à préciser' : 'date à préciser'}
            detail={`${aPreciser.map(nomCourt).join(', ')}, en ${moisDansLaPhrase(aPreciser[0].date)}`}
            onClick={() => onChoisir(aPreciser[0])}
          />
        )}
      </ul>
      {pied}
    </section>
  )
}

function Ligne({ grand, titre, detail, onClick }: { grand: number; titre: string; detail: string | null; onClick?: () => void }) {
  const contenu = (
    <>
      <span className="min-w-12 shrink-0 font-display text-[1.6rem] leading-none font-bold tracking-[-0.03em] text-textPrimary tabular-nums">
        {grand}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold text-textPrimary">{titre}</span>
        {detail && <span className="line-clamp-2 text-[13px] leading-snug text-textDim">{detail}</span>}
      </span>
      {onClick && <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-textDim transition-transform group-hover:translate-x-0.5" />}
    </>
  )
  return (
    <li className="border-b border-lineStrong">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={`${grand} ${titre}${detail ? ` : ${detail}` : ''}`}
          className="group flex min-h-16 w-full items-center gap-4 py-3.5 text-left"
        >
          {contenu}
        </button>
      ) : (
        <div className="flex min-h-16 items-center gap-4 py-3.5">{contenu}</div>
      )}
    </li>
  )
}
