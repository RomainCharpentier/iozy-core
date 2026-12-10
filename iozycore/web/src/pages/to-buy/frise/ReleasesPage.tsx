import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getReleaseCalendar } from '@/common/api/insights'
import { listEntityTypes } from '@/common/api/entityTypes'
import { listWorks } from '@/common/api/works'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal, periodeSurUnAn } from '@/common/lib/releaseDate'
import { useNow } from '@/common/hooks/useNow'
import { useAuth } from '@/common/hooks/useAuth'
import { Chip } from '@/common/components/Chip'
import { EtatVide } from '@/common/components/EtatVide'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { NombreAnime } from '@/common/components/NombreAnime'
import { ReleaseRefreshLine } from '@/common/components/ReleaseRefreshLine'
import { Squelette } from '@/common/components/Squelette'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { useReleaseRefresh } from '@/common/hooks/useReleaseRefresh'
import { useJeLAi } from '@/common/hooks/useJeLAi'
import { useSortisPasChezToi } from '@/common/hooks/useListeAAcheter'
import type { ReleaseEntryDto, WorkProgressDto } from '@/common/types/api'
import { AbonnementAgenda } from './AbonnementAgenda'
import { cleDeSortie, compterParCategorie, estManquante, grouperParMois, joursAvant, moisDansLaPhrase, nomCourtLigne, resumerSorties } from './releaseCalendar'
import { CalendrierSorties } from './CalendrierSorties'
import { ColonneSorties } from './ColonneSorties'
import { useJeLAiSortie, nomDeSortie } from './useJeLAiSortie'
import { VoletSortie } from './VoletSortie'
import { DialoguePrix, type AchatSansPrix } from '@/pages/to-buy/DialoguePrix'
import { titreLigne } from '@/common/lib/libellesAchat'

const RETOUR = { to: '/to-buy?vue=frise', libelle: 'Mes manques' }
const ENTRES_MAX = 6
const MOIS_COURT = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' })

/** The works the collector has, most recently moved first: what "came in" before today. */
function dernieresEntrees(oeuvres: WorkProgressDto[]): WorkProgressDto[] {
  return oeuvres
    .filter((o) => o.ownedCount > 0 && o.lastMovedAt)
    .sort((a, b) => (b.lastMovedAt ?? '').localeCompare(a.lastMovedAt ?? ''))
    .slice(0, ENTRES_MAX)
}

/**
 * Sorties, as a timeline: today is a vertical line. On its left, what is
 * out and not here yet (outlined, A-21); on its right, what comes out, in the
 * order of the dates, with the days left in big numbers. A row to scroll
 * sideways; the filters, read from the data, keep only the categories that
 * have a release.
 *
 * <p>What the collection does not have yet is outlined in the vivid tone; what
 * it has is a plain cover. Nothing is written under a cover but its title and
 * its day.
 *
 * <h2>A tap chooses, the panel acts (lot 251, A-22)</h2>
 * A tap on a release never writes: it opens the panel of that release (a column
 * on a computer, a sheet on a phone), where "Je l'ai précommandé" is a button of
 * its own, with "Annuler" in the message that follows. The row is scrolled with
 * a finger: a write on a mere tap was bound to happen by accident. The state of the sources is
 * one line, and the agenda subscription replaces the .ics file.
 */
export function ReleasesPage() {
  const now = useNow()
  const aujourdHui = isoLocal(now)
  const { from, to } = periodeSurUnAn(now)
  const { estInvite } = useAuth()
  const [categorie, setCategorie] = useState<string | null>(null)

  const calendrierQuery = useQuery({
    queryKey: queryKeys.insights.releases(from, to),
    queryFn: () => getReleaseCalendar(from, to),
  })
  const typesQuery = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const oeuvresQuery = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks, enabled: !estInvite })
  const sortis = useSortisPasChezToi()
  const typesParId = useMemo(() => new Map((typesQuery.data ?? []).map((t) => [t.id, t])), [typesQuery.data])
  const { status: etatMiseAJour, launch: startRefresh } = useReleaseRefresh()
  const jamaisConsultees = !!etatMiseAJour?.available && !etatMiseAJour.lastRun

  const toutes = calendrierQuery.data?.entries ?? []
  // Nothing listed and the sources never read: the empty state carries the one button.
  const firstSearch =
    calendrierQuery.isSuccess && toutes.length === 0 && jamaisConsultees && !estInvite && !etatMiseAJour?.running
  const comptes = compterParCategorie(toutes)
  // A chosen category that no longer has a release falls back on "Tout": a
  // chip that cannot be seen must not filter silently.
  const categorieActive = categorie && comptes.has(categorie) ? categorie : null
  const visibles = categorieActive ? toutes.filter((e) => e.entityTypeId === categorieActive) : toutes
  const aVenir = grouperParMois(visibles).flatMap((m) => m.entries)
  const premiere = aVenir.find((e) => e.precision === 'DAY' && e.date >= aujourdHui) ?? aVenir[0] ?? null
  const entrees = categorieActive
    ? dernieresEntrees((oeuvresQuery.data ?? []).filter((o) => o.entityTypeId === categorieActive))
    : dernieresEntrees(oeuvresQuery.data ?? [])

  usePleinCadre(premiere?.coverImageUrl)

  // The row opens on today, with a little of the past on its left: what comes out is what one came for.
  const rangee = useRef<HTMLDivElement>(null)
  const aujourdhuiRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (rangee.current && aujourdhuiRef.current) rangee.current.scrollLeft = Math.max(0, aujourdhuiRef.current.offsetLeft - 150)
  }, [aVenir.length, sortis.length])

  // The wheel moves the row sideways while the pointer is over it, so one can
  // scroll it without a trackpad. At either end the wheel goes back to the page.
  useEffect(() => {
    const element = rangee.current
    if (!element) return
    const surRoulette = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const max = element.scrollWidth - element.clientWidth
      const versLaDroite = event.deltaY > 0
      if (max <= 0 || (versLaDroite && element.scrollLeft >= max - 1) || (!versLaDroite && element.scrollLeft <= 0)) return
      event.preventDefault()
      element.scrollLeft += event.deltaY
    }
    element.addEventListener('wheel', surRoulette, { passive: false })
    return () => element.removeEventListener('wheel', surRoulette)
  }, [aVenir.length, sortis.length])

  const jeLAi = useJeLAiSortie()
  // The chosen release, by its key: a filter that hides it closes the panel.
  const [cleChoisie, setCleChoisie] = useState<string | null>(null)
  const choisie = aVenir.find((e) => cleDeSortie(e) === cleChoisie) ?? null
  const fermer = useCallback(() => {
    const cle = cleChoisie
    setCleChoisie(null)
    // The focus goes back to the release that was chosen.
    if (cle) rangee.current?.querySelector<HTMLElement>(`[data-cle="${CSS.escape(cle)}"]`)?.focus()
  }, [cleChoisie])

  const [aPrix, setAPrix] = useState<AchatSansPrix[] | null>(null)
  const jeLAiSorti = useJeLAi(({ ownershipId, ligne }) => setAPrix([{ ownershipId, nom: titreLigne(ligne), suggere: null }]))
  const resume = resumerSorties(visibles, aujourdHui)
  const moisDeSorties = grouperParMois(visibles)
  const arrives = entrees.filter((o) => o.lastMovedAt && isoLocal(new Date(o.lastMovedAt)).slice(0, 7) === aujourdHui.slice(0, 7))
  const derniere = aVenir.at(-1)
  const aDuContenu = toutes.length > 0 || sortis.length > 0
  const versLesSortis = () => document.getElementById('sortis-pas-chez-toi')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const defiler = (sens: 1 | -1) => rangee.current?.scrollBy({ left: sens * 480, behavior: 'smooth' })

  return (
    <div className={aDuContenu ? 'lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-10' : ''}>
      {choisie && (
        <>
          {/* On a phone the sheet covers the page: a tap beside it closes it. */}
          <div aria-hidden="true" onClick={fermer} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
          <VoletSortie
            entry={choisie}
            aujourdHui={aujourdHui}
            categorie={typesParId.get(choisie.entityTypeId)?.label ?? null}
            onFermer={fermer}
            onPrecommander={estInvite ? undefined : () => jeLAi.mutate(choisie)}
            enCours={jeLAi.isPending}
          />
        </>
      )}
      {/* The panel takes the place of the column on a computer; on a phone it is a sheet over the page. */}
      {aDuContenu && (
        <div className={`mb-10 lg:mb-0 ${choisie ? 'lg:hidden' : ''}`}>
          <ColonneSorties
            resume={resume}
            sortis={sortis}
            aujourdHui={aujourdHui}
            onChoisir={(entry) => setCleChoisie(cleDeSortie(entry))}
            versLesSortis={versLesSortis}
            pied={!estInvite && <div className="mt-6"><AbonnementAgenda /></div>}
          />
        </div>
      )}
    <div className="flex min-w-0 flex-col gap-10">

      {calendrierQuery.isError && <ErrorBanner message={calendrierQuery.error.message} />}
      {calendrierQuery.isLoading && <Squelette lignes={4} />}
      {jeLAi.isError && <ErrorBanner message={jeLAi.error.message} />}
      {firstSearch && startRefresh.isError && <ErrorBanner message={startRefresh.error.message} />}

      {calendrierQuery.isSuccess && toutes.length === 0 && (
        <EtatVide
          icone={CalendarDays}
          titre={jamaisConsultees ? "Les sorties n'ont pas encore été cherchées." : "Rien d'annoncé pour l'année qui vient."}
          detail={
            estInvite
              ? jamaisConsultees
                ? "Les sources n'ont pas encore été lues."
                : 'Aucune sortie annoncée pour cette collection.'
              : jamaisConsultees
                ? 'Les sources seront lues pour ta collection et tes envies.'
                : 'Ajoute une œuvre à ta collection ou à tes envies, ou suis-la depuis sa fiche, pour voir ses sorties ici.'
          }
          action={
            firstSearch ? (
              <button
                type="button"
                onClick={() => startRefresh.mutate()}
                disabled={startRefresh.isPending}
                className="btn-primaire"
              >
                Chercher les sorties
              </button>
            ) : undefined
          }
        />
      )}

      {toutes.length > 0 && (
        <>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl leading-tight font-bold tracking-[-0.02em] text-textPrimary md:text-3xl">
                {derniere ? `Du ${jourDansLaPhrase(aujourdHui, aujourdHui)} ${derniere.precision === 'DAY' ? `au ${jourDansLaPhrase(derniere.date, aujourdHui)}` : `à ${moisDansLaPhrase(derniere.date)}`}` : 'À venir'}
              </h2>
              <div className="hidden shrink-0 gap-2 md:flex">
                <button type="button" onClick={() => defiler(-1)} aria-label="Plus tôt sur la frise" className="iozy-verre grid h-11 w-11 place-items-center rounded-full text-textPrimary">
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => defiler(1)} aria-label="Plus tard sur la frise" className="iozy-verre grid h-11 w-11 place-items-center rounded-full text-textPrimary">
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
            {comptes.size > 1 && (
              <div className="defilement-discret flex max-w-full gap-2 overflow-x-auto" role="group" aria-label="Filtrer par catégorie">
                <Chip label="Tout" isActive={categorieActive === null} onClick={() => setCategorie(null)} count={toutes.length} />
                {[...comptes.entries()].map(([typeId, compte]) => (
                  <Chip
                    key={typeId}
                    label={typesParId.get(typeId)?.label ?? 'Catégorie'}
                    isActive={categorieActive === typeId}
                    onClick={() => setCategorie(typeId)}
                    count={compte}
                  />
                ))}
              </div>
            )}
          </div>

          <section aria-label="Frise des sorties" className="relative -mx-4 [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-56px),transparent)] md:-mx-6 lg:mx-0">
            <div ref={rangee} className="defilement-discret flex items-end gap-5 overflow-x-auto px-4 pb-6 md:px-6">
              {sortis.length > 0 && (
                <ul aria-label="Déjà sortis" className="flex shrink-0 items-end gap-4">
                  {sortis.map((ligne) => (
                    <li key={`${ligne.entityId}:${ligne.elements[0]?.key ?? ''}`} className="w-28 shrink-0 md:w-32">
                      <Link to={`/entity/${ligne.entityId}`} state={{ retour: RETOUR }} className="group block" aria-label={`${nomCourtLigne(ligne)}, sorti, pas encore chez toi`}>
                        <span className="iozy-manque iozy-teinte block aspect-[2/3] overflow-hidden rounded-lg p-1">
                          <Jaquette
                            src={ligne.elements[0]?.coverImageUrl ?? ligne.coverImageUrl}
                            className="h-full w-full rounded-[5px] object-cover transition duration-500 group-hover:scale-105"
                            repli={<span className="block h-full w-full bg-surface2" />}
                          />
                        </span>
                        <span className="mt-2 block line-clamp-2 font-display text-[15px] leading-tight font-bold text-textPrimary">{nomCourtLigne(ligne)}</span>
                        <span className="block text-xs text-textDim">sorti, pas encore chez toi</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <div ref={aujourdhuiRef} aria-hidden="true" className="relative mx-2 flex h-[21rem] w-1 shrink-0 self-end rounded-full bg-textPrimary">
                <span className="absolute top-0 right-4 w-32 text-right text-[11px] font-bold tracking-[0.16em] text-textPrimary uppercase">Aujourd’hui</span>
              </div>

              <ul aria-label="Ce qui sort" className="flex shrink-0 items-end gap-6">
                {aVenir.map((entry) => (
                  <li key={cleDeSortie(entry)} className="shrink-0">
                    <Sortie
                      entry={entry}
                      aujourdHui={aujourdHui}
                      grande={entry === premiere}
                      choisie={cleDeSortie(entry) === cleChoisie}
                      onChoisir={() => setCleChoisie(cleDeSortie(entry))}
                    />
                  </li>
                ))}
              </ul>
              <p className="w-44 shrink-0 pb-10 text-sm text-textDim">
                {aVenir.length > 3 ? 'C’est tout pour l’année.' : 'Rien d’autre d’annoncé pour l’instant.'}
              </p>
            </div>
          </section>
        </>
      )}

      {aDuContenu && (
        <CalendrierSorties
          sortis={sortis}
          mois={moisDeSorties}
          aujourdHui={aujourdHui}
          cleChoisie={cleChoisie}
          onChoisir={(entry) => setCleChoisie(cleDeSortie(entry))}
          onJeLAi={estInvite ? undefined : (ligne) => jeLAiSorti.mutate(ligne)}
          enCours={jeLAiSorti.isPending}
        />
      )}

      {arrives.length > 0 && (
        <p className="text-sm text-textDim">
          Arrivés chez toi en {moisDansLaPhrase(aujourdHui).replace(/ \d{4}$/, '')} :{' '}
          {arrives.map((oeuvre, i) => (
            <span key={oeuvre.entityId}>
              {i > 0 && ', '}
              <Link to={`/entity/${oeuvre.entityId}`} state={{ retour: RETOUR }} className="font-semibold text-textPrimary hover:underline">
                {oeuvre.title}
              </Link>
            </span>
          ))}
          .
        </p>
      )}

      {/* Only once the calendar is read: an agenda opened before would move into the column and close. */}
      {calendrierQuery.isSuccess && !aDuContenu && !estInvite && <AbonnementAgenda />}
      {/* The empty state already asks for the first search: the line would say it twice. */}
      {!firstSearch && <ReleaseRefreshLine />}
    </div>
    {aPrix && <DialoguePrix achats={aPrix} onFermer={() => setAPrix(null)} />}
    </div>
  )
}

const JOUR_MOIS = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const JOUR_MOIS_AN = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "5 décembre", "18 mars 2027": the year only when it is not this one. */
function jourDansLaPhrase(jour: string, aujourdHui: string): string {
  const date = new Date(`${jour}T00:00:00Z`)
  return (jour.slice(0, 4) === aujourdHui.slice(0, 4) ? JOUR_MOIS : JOUR_MOIS_AN).format(date)
}

/** One release on the timeline: its cover, its days in big, its title. A tap chooses it; nothing is written. */
function Sortie({
  entry,
  aujourdHui,
  grande,
  choisie,
  onChoisir,
}: {
  entry: ReleaseEntryDto
  aujourdHui: string
  grande: boolean
  choisie: boolean
  onChoisir: () => void
}) {
  const manquante = estManquante(entry)
  const auJour = entry.precision === 'DAY'
  const jours = auJour ? joursAvant(entry.date, aujourdHui) : null
  const [a, m] = entry.date.split('-').map(Number)
  const mois = MOIS_COURT.format(new Date(Date.UTC(a, m - 1, 1)))
  const largeur = grande ? 'w-52 md:w-60' : 'w-36 md:w-44'
  const nom = `${nomDeSortie(entry)}, ${auJour ? (jours === 0 ? "aujourd'hui" : `dans ${jours} jour${(jours ?? 0) > 1 ? 's' : ''}`) : `en ${mois}, date à préciser`}`

  return (
    <button
      type="button"
      onClick={onChoisir}
      aria-label={nom}
      aria-pressed={choisie}
      data-cle={cleDeSortie(entry)}
      className={`group block rounded-xl text-left ${largeur} ${choisie ? 'ring-2 ring-textPrimary ring-offset-4 ring-offset-transparent' : ''}`}
    >
      <span className={`block aspect-[2/3] overflow-hidden ${manquante ? 'iozy-manque iozy-teinte rounded-lg p-1' : ''}`}>
        <Jaquette
          src={entry.coverImageUrl}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          repli={<span className="block h-full w-full bg-surface2" />}
        />
      </span>
      <span
        aria-hidden="true"
        className={`mt-3 block font-display leading-[0.85] font-bold tracking-[-0.05em] text-textPrimary ${grande ? 'text-[4.5rem] md:text-[6rem]' : 'text-5xl'}`}
      >
        {jours !== null ? (
          jours <= 0 ? (
            "Auj."
          ) : (
            <>
              <NombreAnime valeur={jours} />
              <span className="ml-1 text-xl font-semibold tracking-normal text-textDim">j</span>
            </>
          )
        ) : (
          <span className="text-3xl">{mois}</span>
        )}
      </span>
      <span aria-hidden="true" className={`mt-2 block line-clamp-2 font-display leading-tight font-bold text-textPrimary ${grande ? 'text-xl' : 'text-[15px]'}`}>
        {entry.entityTitle}
      </span>
      {entry.label && (
        <span aria-hidden="true" className="block truncate text-xs text-textDim">
          {entry.label}
        </span>
      )}
      {auJour && (
        <span aria-hidden="true" className="block text-xs text-textDim">
          {new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${entry.date}T00:00:00Z`))}
        </span>
      )}
    </button>
  )
}
