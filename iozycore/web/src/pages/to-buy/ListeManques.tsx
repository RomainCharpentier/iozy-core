import { NombreAnime } from '@/common/components/NombreAnime'
import { Suspense, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useOutlet } from 'react-router-dom'
import { ChevronRight, ScanBarcode, ShoppingBag, Tag } from 'lucide-react'
import { cleLigne } from '@/common/hooks/useJeLAi'
import { useAuth } from '@/common/hooks/useAuth'
import { useAcheter } from './useAcheter'
import { useJeLesAi } from './useJeLesAi'
import { BlocBudget } from './BlocBudget'
import { LigneAAcheter } from './LigneAAcheter'
import { BarreChoix } from './BarreChoix'
import { SeriesRepliees } from './SeriesRepliees'
import { estimerCout } from './coutPourFinir'
import { grouperLignes, raisonDeLaLigne } from '@/common/lib/groupesAAcheter'
import { detailDepense, libelleMoisDepense } from '@/common/lib/libellesAchat'
import { PanneauLateral } from './PanneauLateral'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Squelette, SqueletteListe } from '@/common/components/Squelette'
import { formaterEuros } from '@/common/lib/formats'
import { isoLocal } from '@/common/lib/releaseDate'
import { grandeLigneDuMois } from './grandeLigneDuMois'
import type { EntityTypeDto, MonthSpendingDto, ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'
import { cleElement, compteSection, manquesParType, type SectionManques } from './manquesParType'
import { listEntityTypes } from '@/common/api/entityTypes'
import { fetchPocket, listWorks } from '@/common/api/works'
import { queryKeys } from '@/common/lib/queryKeys'

/**
 * The size of the month spent: as big as it gets, but always on one line in
 * its panel. A digit of the display font is about 0.58 of its size wide, so
 * the size is the width of the panel (`cqi`) shared among the characters.
 */
function tailleDuMontant(montant: string): string {
  return `min(150px, calc(100cqi / ${(montant.length * 0.58).toFixed(2)}))`
}

function GrandeLigneDuMois({ mois }: { mois: MonthSpendingDto }) {
  const ligne = grandeLigneDuMois(mois)
  if (ligne.genre === 'montant' && !ligne.complet) {
    return <p className="font-display text-outil leading-none font-bold tracking-[-0.05em] whitespace-nowrap tabular-nums">{ligne.texte}</p>
  }
  return (
    <p className="font-display leading-[0.85] font-bold tracking-[-0.06em] whitespace-nowrap" style={{ fontSize: tailleDuMontant(ligne.texte) }}>
      {ligne.genre === 'montant' ? <NombreAnime valeur={mois.spent} format={formaterEuros} /> : ligne.texte}
    </p>
  )
}

/**
 * The "Liste" view of "Mes manques" (lot 216, then the merge with Sorties):
 * what is on sale and not here yet. The "Frise" view is the former Sorties page.
 *
 * <h2>Three things, one screen</h2>
 * <ul>
 *   <li>the month spent, in a huge number: the prices of the copies bought
 *       this month, by purchase date (see MonthSpending on the server);</li>
 *   <li>the optional budget, a ring in the vivid tone when it is set;</li>
 *   <li>ONE list of what to buy: releases ahead, what completes an ongoing
 *       work, wishes - soonest release first, then the work closest to
 *       complete. "Je l'ai" acts in place, at once, with "Annuler".</li>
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
  const { liste, mois, couts, budget } = useAcheter()
  const { estInvite } = useAuth()
  const jeLesAi = useJeLesAi()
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
  const sections = useMemo(() => manquesParType(lignes, oeuvres.data ?? [], aujourdHui), [lignes, oeuvres.data, aujourdHui])

  const section = ({ entityTypeId, lignes: contenu, enPause, tellesQuelles }: SectionManques) => {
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
            />
          ))}
        </ul>
        <SeriesRepliees statut="PAUSED" series={enPause} lecture={estInvite} />
        <SeriesRepliees statut="DROPPED" series={tellesQuelles} lecture={estInvite} />
      </section>
    )
  }

  const rien = sections.length === 0
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 pb-28 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-12">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24">
        <section aria-labelledby="titre-depense" className="flex min-w-0 flex-col gap-3 bg-accent [container-type:inline-size] p-7 text-accentInk [&_.iozy-verre]:!bg-background [&_.iozy-verre]:text-textPrimary">
          <h2 id="titre-depense" className="iozy-teinte text-[13px] font-bold tracking-[0.16em] uppercase">
            {mois.data ? libelleMoisDepense(mois.data.month) : 'Dépensé ce mois-ci'}
          </h2>
          {mois.isPending ? (
            <Squelette lignes={2} />
          ) : mois.isError ? (
            <ErrorBanner message={mois.error.message} />
          ) : (
            <>
              <GrandeLigneDuMois mois={mois.data} />
              <p className="text-base font-medium">{detailDepense(mois.data.pricedCount, mois.data.unpricedCount)}</p>
              <div className="mt-3">
                <BlocBudget
                  depense={mois.data.spent}
                  budget={mois.data.monthlyBudget}
                  enregistrement={budget.isPending}
                  onEnregistrer={(montant) => budget.mutateAsync(montant)}
                />
              </div>
            </>
          )}
        </section>
        <PourAcheterMieux className="hidden lg:flex" />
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

      {/* On a phone the list comes first: the tools wait under it. */}
      <PourAcheterMieux className="flex lg:hidden" />

      {nombreChoisi > 0 && (
        <BarreChoix
          nombre={nombreChoisi}
          total={totalChoisi}
          enCours={jeLesAi.isPending}
          onVider={vider}
          onJeLesAi={() => jeLesAi.mutate(choisies, { onSuccess: vider })}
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

/** The two tools under the month (maquette): a listing to judge, a shelf to check. */
function PourAcheterMieux({ className }: { className: string }) {
  return (
    <nav aria-label="Pour acheter mieux" className={`flex-col gap-3 ${className}`}>
      <Carte to="analyse" icone={<Tag size={18} />} titre="Analyser une annonce" detail="Un lot d’occasion : ce qui t’intéresse dedans, et à quel prix" />
      <Carte to="/scan" icone={<ScanBarcode size={18} />} titre="En boutique" detail="Scanne en rayon : tu sais tout de suite si tu l’as" />
    </nav>
  )
}

/** A way to buy better, under the month (maquette): an icon, what it is, what it is for. */
function Carte({ to, icone, titre, detail }: { to: string; icone: ReactNode; titre: string; detail: string }) {
  return (
    <Link to={to} className="flex items-center gap-4 rounded-2xl barre-verre p-4 ring-1 ring-ligneVerre transition hover:ring-textDim">
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface2 text-textPrimary">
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
