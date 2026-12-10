import { Suspense, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useOutlet } from 'react-router-dom'
import { CalendarDays, ChevronRight, ScanBarcode, ShoppingBag, Tag } from 'lucide-react'
import { cleLigne } from '@/common/hooks/useJeLAi'
import { useAuth } from '@/common/hooks/useAuth'
import { useAcheter } from './useAcheter'
import { useJeLesAi } from './useJeLesAi'
import { useArreterDeVouloir } from './useArreterDeVouloir'
import { useEcarter } from './useEcarter'
import { DialogueEcarter } from './DialogueEcarter'
import { EcartesReplies } from './EcartesReplies'
import { LigneAAcheter } from './LigneAAcheter'
import { BarreChoix } from './BarreChoix'
import { SeriesRepliees } from './SeriesRepliees'
import { estimerCout } from './coutPourFinir'
import { grouperLignes, raisonDeLaLigne } from '@/common/lib/groupesAAcheter'
import { PanneauLateral } from './PanneauLateral'
import { DialoguePrix, type AchatSansPrix } from './DialoguePrix'
import { titreLigne } from '@/common/lib/libellesAchat'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Squelette, SqueletteListe } from '@/common/components/Squelette'
import { formaterEuros } from '@/common/lib/formats'
import { montantEstime } from '@/common/lib/couverture'
import { isoLocal } from '@/common/lib/releaseDate'
import type { CollectionSpendingDto, CollectionValueDto, EntityTypeDto, ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'
import type { UseQueryResult } from '@tanstack/react-query'
import { cleElement, compteSection, manquesParType, type SectionManques } from './manquesParType'
import { listEntityTypes } from '@/common/api/entityTypes'
import { fetchPocket, listExclusions, listWorks } from '@/common/api/works'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * The "Liste" view of "Mes manques" (lot 216, then the merge with Sorties):
 * what is on sale and not here yet. The "Frise" view is the former Sorties page.
 *
 * <h2>Two sums, one list</h2>
 * <ul>
 *   <li>what it costs to have everything on sale, from the known prices only,
 *       and what the collection owned today already cost (no budget: the
 *       owner does not want one);</li>
 *   <li>the list, one section per type (see manquesParType): choose, then
 *       "Je les ai" in the bar, at once, with "Annuler".</li>
 * </ul>
 *
 * <h2>The listing analysis opens beside it</h2>
 * "Analyser une annonce" opens the existing analysis in a side panel, at
 * `/to-buy/analyse` (a child route: the router renders it in the outlet,
 * and this page draws the panel). `/purchase-analysis` keeps working on its
 * own.
 *
 * <h2>The backdrop</h2>
 * The cover of the first thing to buy: what the page is about right now.
 */
export function ListeManques() {
  const { liste, paye, vaut, couts } = useAcheter()
  const { estInvite } = useAuth()
  const [aPrix, setAPrix] = useState<AchatSansPrix[] | null>(null)
  const arreter = useArreterDeVouloir()
  const jeLesAi = useJeLesAi((achats) =>
    setAPrix(achats.map(({ ownershipId, ligne }) => ({ ownershipId, nom: titreLigne(ligne), suggere: estimerCout(ligne, couts)?.montant ?? null }))),
  )
  const panneau = useOutlet()
  const navigate = useNavigate()
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const oeuvres = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks, enabled: !estInvite })
  const poche = useQuery({ queryKey: queryKeys.works.pocket, queryFn: fetchPocket, enabled: !estInvite })
  const lignes = useMemo(() => liste.data ?? [], [liste.data])
  const [aujourdHui] = useState(() => isoLocal(new Date()))
  const groupes = useMemo(() => grouperLignes(lignes, aujourdHui), [lignes, aujourdHui])
  const premiere = groupes.sortis[0] ?? groupes.suite[0] ?? lignes[0]
  usePleinCadre(premiere ? (premiere.elements[0]?.coverImageUrl ?? premiere.coverImageUrl) : null)

  // Choose, then act (A-22): the choice is a set of element keys; an element gone from the list leaves it.
  const [choix, setChoix] = useState<Set<string>>(new Set())
  const choisies = lignes.flatMap((l) => {
    const elements = l.elements.filter((e) => choix.has(cleElement(l, e)))
    return elements.length > 0 ? [{ ...l, elements }] : []
  })
  const basculer = (cles: string[], ajouter: boolean) =>
    setChoix((avant) => {
      const apres = new Set(avant)
      for (const cle of cles) {
        if (ajouter) apres.add(cle)
        else apres.delete(cle)
      }
      return apres
    })
  // The round takes the next element, or empties the line's choice.
  const basculerLigne = (ligne: ToBuyLineDto) => {
    const cles = ligne.elements.map((e) => cleElement(ligne, e))
    const aucune = !cles.some((c) => choix.has(c))
    basculer(aucune ? cles.slice(0, 1) : cles, aucune)
  }
  const basculerElement = (ligne: ToBuyLineDto, element: ToBuyElementDto) => {
    const cle = cleElement(ligne, element)
    basculer([cle], !choix.has(cle))
  }
  const vider = useCallback(() => setChoix(new Set()), [])
  const prixDe = (ligne: ToBuyLineDto) => estimerCout(ligne, couts)
  const prixConnus = choisies.map(prixDe).filter((p): p is NonNullable<typeof p> => p !== null)
  const totalChoisi = prixConnus.length > 0 ? Math.round(prixConnus.reduce((s, p) => s + p.montant, 0) * 100) / 100 : null
  const nombreChoisi = choisies.reduce((n, l) => n + l.elements.length, 0)

  const typeDe = (id: string): EntityTypeDto | undefined => types.data?.find((t) => t.id === id)
  const bandeDe = (ligne: ToBuyLineDto) => {
    if (ligne.kind === 'WISH') return null
    const oeuvre = oeuvres.data?.find((o) => o.entityId === ligne.entityId)
    const copie = poche.data?.find((o) => o.entityId === ligne.entityId)
    return oeuvre?.totalCount && copie ? { possedes: copie.ownedNumbers, total: oeuvre.totalCount } : null
  }
  const exclusions = useQuery({ queryKey: queryKeys.works.exclusions, queryFn: listExclusions, enabled: !estInvite })
  const sections = useMemo(
    () => manquesParType(lignes, oeuvres.data ?? [], aujourdHui, exclusions.data),
    [lignes, oeuvres.data, aujourdHui, exclusions.data],
  )
  const [aEcarter, setAEcarter] = useState<ToBuyLineDto | null>(null)
  const { ecarter, reprendre } = useEcarter()

  const section = ({ entityTypeId, lignes: contenu, enPause, tellesQuelles, ecartes }: SectionManques) => {
    const type = typeDe(entityTypeId)
    const nom = type?.label ?? 'Autres'
    const prix = contenu.map(({ ligne }) => prixDe(ligne)).filter((p): p is NonNullable<typeof p> => p !== null)
    const somme = prix.reduce((s, p) => s + p.montant, 0)
    return (
      <section key={entityTypeId} aria-labelledby={`type-${entityTypeId}`} className="mb-10 flex break-inside-avoid flex-col">
        <div className="flex items-baseline justify-between gap-3 border-b border-ligneVerre pb-2">
          <h2 id={`type-${entityTypeId}`} className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
            {nom}
          </h2>
          {contenu.length > 0 && (
            <span className="text-[13.5px] text-textDim tabular-nums">
              {compteSection(contenu.map((c) => c.ligne))}
              {prix.length > 0 && ` · ≈ ${formaterEuros(Math.round(somme * 100) / 100)}`}
            </span>
          )}
        </div>
        <ul className="flex flex-col">
          {contenu.map(({ ligne, groupe }) => (
            <LigneAAcheter
              key={cleLigne(ligne)}
              ligne={ligne}
              type={type}
              raison={raisonDeLaLigne(ligne, groupe, aujourdHui)}
              prix={prixDe(ligne)}
              bande={groupe === 'envies' ? null : bandeDe(ligne)}
              choisis={new Set(ligne.elements.filter((e) => choix.has(cleElement(ligne, e))).map((e) => e.key))}
              onChoisir={estInvite ? undefined : () => basculerLigne(ligne)}
              onChoisirElement={estInvite ? undefined : (element) => basculerElement(ligne, element)}
              onArreter={estInvite ? undefined : (arret) => arreter.mutate({ ligne, arret })}
              onEcarter={estInvite ? undefined : () => setAEcarter(ligne)}
            />
          ))}
        </ul>
        <SeriesRepliees statut="PAUSED" series={enPause} lecture={estInvite} />
        <SeriesRepliees statut="DROPPED" series={tellesQuelles} lecture={estInvite} />
        <EcartesReplies
          ecartes={ecartes}
          enCours={reprendre.isPending}
          onReprendre={estInvite ? undefined : (e) => reprendre.mutate([{ entityId: e.entityId, key: e.elementKey }])}
        />
      </section>
    )
  }

  const rien = sections.length === 0
  const enVente = sections.flatMap((s) => s.lignes.map((c) => c.ligne))
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 pb-28 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-12">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24">
        <Bilan lignes={enVente} prixDe={prixDe} paye={paye} vaut={vaut} />
        <PourAcheterMieux />
      </aside>

      <div className="min-w-0">
        {liste.isPending ? (
          <SqueletteListe lignes={6} />
        ) : liste.isError ? (
          <ErrorBanner message={liste.error.message} />
        ) : rien ? (
          <EtatVide
            icone={ShoppingBag}
            titre="Rien à acheter pour l’instant."
            detail="Tes envies, la suite de tes séries et les sorties à venir arriveront ici."
          />
        ) : (
          <div className="gap-12 xl:columns-2">{sections.map(section)}</div>
        )}
      </div>

      {nombreChoisi > 0 && (
        <BarreChoix
          nombre={nombreChoisi}
          total={totalChoisi}
          enCours={jeLesAi.isPending}
          onVider={vider}
          onJeLesAi={() => jeLesAi.mutate(choisies, { onSuccess: vider })}
        />
      )}

      {aPrix && <DialoguePrix achats={aPrix} onFermer={() => setAPrix(null)} />}
      {aEcarter && (
        <DialogueEcarter
          ligne={aEcarter}
          onFermer={() => setAEcarter(null)}
          onEcarter={(keys) => ecarter.mutate({ entityId: aEcarter.entityId, titre: aEcarter.title, keys })}
        />
      )}

      {panneau && (
        <PanneauLateral titre="Analyser une annonce" onFermer={() => navigate('/to-buy')}>
          {/* The analysis loads on demand: only the panel waits, not the page. */}
          <Suspense fallback={<Squelette lignes={6} />}>{panneau}</Suspense>
        </PanneauLateral>
      )}
    </div>
  )
}

/**
 * The tools under the sums (maquette), above the list on a phone too: the
 * scan must not wait at the bottom of the page (owner, 2026-12-10). The scan
 * comes first, in the vivid tone; then the release calendar (owner,
 * 2026-12-10: a card on the left, not a Liste/Frise switch); then a listing to judge. The scan reads a
 * book's barcode: mangas only, and it says so.
 */
function PourAcheterMieux() {
  return (
    <nav aria-label="Pour acheter mieux" className="flex flex-col gap-3">
      <Carte
        to="/scan"
        fort
        icone={<ScanBarcode size={18} />}
        titre="Scanner en rayon"
        detail="À toi, dans ta liste ou pas chez toi, puis « Je l’achète ». Mangas seulement."
      />
      <Carte to="/to-buy?vue=frise" icone={<CalendarDays size={18} />} titre="Calendrier des sorties" detail="Ce qui est sorti et ce qui arrive, jour par jour" />
      <Carte to="analyse" icone={<Tag size={18} />} titre="Analyser une annonce" detail="Un lot d’occasion : ce qui t’intéresse dedans, et à quel prix" />
    </nav>
  )
}

/** A way to buy better (maquette): an icon, what it is, what it is for. */
function Carte({ to, icone, titre, detail, fort = false }: { to: string; icone: ReactNode; titre: string; detail: string; fort?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-4 rounded-2xl barre-verre p-4 ring-1 ring-ligneVerre transition hover:ring-textDim">
      <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full ${fort ? 'bg-accent text-accentInk' : 'bg-surface2 text-textPrimary'}`}>
        {icone}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-bold text-textPrimary">{titre}</span>
        <span className="text-[13px] leading-snug text-textDim">{detail}</span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-textDim" />
    </Link>
  )
}

/**
 * The two sums of "Mes manques" (maquette `mes-manques-v5.html`). The first
 * adds the known prices only and says how many it covers: a price nobody
 * knows is never guessed. The second is what the copies owned today cost;
 * a copy without a price is counted apart.
 */
function Bilan({
  lignes,
  prixDe,
  paye,
  vaut,
}: {
  lignes: ToBuyLineDto[]
  prixDe: (ligne: ToBuyLineDto) => { montant: number } | null
  paye: UseQueryResult<CollectionSpendingDto>
  vaut: UseQueryResult<CollectionValueDto>
}) {
  const n = lignes.reduce((s, l) => s + l.elements.length, 0)
  const avecPrix = lignes.filter((l) => prixDe(l) !== null)
  const couverts = avecPrix.reduce((s, l) => s + l.elements.length, 0)
  const total = Math.round(avecPrix.reduce((s, l) => s + (prixDe(l)?.montant ?? 0), 0) * 100) / 100
  const detail =
    n === 0 ? 'Rien en vente pour l’instant' : couverts === 0 ? `${n} en vente · aucun prix connu` : couverts === n ? `${n} en vente · tous les prix connus` : `${n} en vente · prix connu pour ${couverts}`
  return (
    <section aria-labelledby="titre-bilan" className="flex flex-col gap-1 rounded-[20px] bg-accent p-6 text-accentInk">
      <h2 id="titre-bilan" className="text-[12px] font-bold tracking-[0.14em] uppercase">
        Pour tout avoir
      </h2>
      <p className="mt-1 font-display text-[52px] leading-none font-bold tracking-[-0.05em] whitespace-nowrap tabular-nums">
        {couverts > 0 ? `≈ ${formaterEuros(total)}` : n === 0 ? 'Rien' : 'prix ?'}
      </p>
      <p className="text-[13.5px]">{detail}</p>
      <hr className="my-3 border-accentInk/30" />
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span>Déjà payé pour ta collection</span>
        <span className="font-display text-2xl font-bold whitespace-nowrap tabular-nums">
          {paye.isPending ? '…' : paye.isError ? 'indisponible' : paye.data.pricedCount === 0 ? '—' : formaterEuros(paye.data.spent)}
        </span>
      </p>
      {paye.data && (paye.data.unpricedCount > 0 || paye.data.pricedCount === 0) && (
        <p className="text-[12.5px]">
          {paye.data.pricedCount === 0
            ? 'Aucun prix noté sur tes exemplaires'
            : `${paye.data.unpricedCount} exemplaire${paye.data.unpricedCount > 1 ? 's' : ''} sans prix, non compté${paye.data.unpricedCount > 1 ? 's' : ''}`}
        </p>
      )}
      <Vaut vaut={vaut} />
    </section>
  )
}

/**
 * What the collection is worth (owner, 2026-12-10): at the new price and at
 * the second-hand price, next to what it cost. Each value adds the known
 * prices only, and says how many objects it covers.
 */
function Vaut({ vaut }: { vaut: UseQueryResult<CollectionValueDto> }) {
  if (vaut.isError) return <p className="text-[12.5px]">Valeur indisponible</p>
  const v = vaut.data
  const ligne = (libelle: string, montant: number, avecPrix: number) => (
    <p className="flex items-baseline justify-between gap-3 text-sm">
      <span>{libelle}</span>
      <span className="font-display text-xl font-bold whitespace-nowrap tabular-nums">
        {!v ? '…' : avecPrix === 0 ? '—' : montantEstime(montant, avecPrix, v.totalActiveOwnershipCount)}
      </span>
    </p>
  )
  return (
    <>
      <hr className="my-3 border-accentInk/30" />
      {ligne('Vaut en neuf', v?.totalKnownValue ?? 0, v?.pricedOwnershipCount ?? 0)}
      {ligne('Vaut en occasion', v?.usedKnownValue ?? 0, v?.usedPricedCount ?? 0)}
      {v && v.totalActiveOwnershipCount > 0 && (
        <p className="text-[12.5px]">
          Prix connu pour {v.pricedOwnershipCount} sur {v.totalActiveOwnershipCount} en neuf, {v.usedPricedCount} en occasion
        </p>
      )}
    </>
  )
}
