import { NombreAnime } from '@/common/components/NombreAnime'
import { Suspense, useCallback, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useOutlet } from 'react-router-dom'
import { ArrowRight, ChevronRight, ScanBarcode, ShoppingBag, Tag } from 'lucide-react'
import { cleLigne } from '@/common/hooks/useJeLAi'
import { useAuth } from '@/common/hooks/useAuth'
import { useAcheter } from './useAcheter'
import { useJeLesAi } from './useJeLesAi'
import { BlocBudget } from './BlocBudget'
import { LigneAAcheter } from './LigneAAcheter'
import { BarreChoix } from './BarreChoix'
import { SeriesRepliees } from './SeriesRepliees'
import { estimerCout } from './coutPourFinir'
import { grouperLignes, raisonDeLaLigne, type GroupesAAcheter } from '@/common/lib/groupesAAcheter'
import { detailDepense, libelleMoisDepense, prochain } from '@/common/lib/libellesAchat'
import { PanneauLateral } from './PanneauLateral'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Squelette, SqueletteListe } from '@/common/components/Squelette'
import { formaterEuros } from '@/common/lib/formats'
import { isoLocal } from '@/common/lib/releaseDate'
import { grandeLigneDuMois } from './grandeLigneDuMois'
import type { EntityTypeDto, MonthSpendingDto, ToBuyLineDto } from '@/common/types/api'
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
 * "À acheter" (lot 216): the third goal of the owner, managing purchases.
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
export function ToBuyPage() {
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

  // Choose, then act (A-22): the choice is a set of line keys; a line gone from the list leaves it.
  const [choix, setChoix] = useState<Set<string>>(new Set())
  const choisies = lignes.filter((l) => choix.has(cleLigne(l)))
  const basculer = (ligne: ToBuyLineDto) =>
    setChoix((avant) => {
      const apres = new Set(avant)
      const cle = cleLigne(ligne)
      if (apres.has(cle)) apres.delete(cle)
      else apres.add(cle)
      return apres
    })
  const vider = useCallback(() => setChoix(new Set()), [])
  const prixDe = (ligne: ToBuyLineDto) => estimerCout(prochain(ligne), couts)
  const prixConnus = choisies.map(prixDe).filter((p): p is NonNullable<typeof p> => p !== null)
  const totalChoisi = prixConnus.length > 0 ? Math.round(prixConnus.reduce((s, p) => s + p.montant, 0) * 100) / 100 : null

  const typeDe = (ligne: ToBuyLineDto): EntityTypeDto | undefined => types.data?.find((t) => t.id === ligne.entityTypeId)
  const bandeDe = (ligne: ToBuyLineDto) => {
    if (ligne.kind === 'WISH') return null
    const oeuvre = oeuvres.data?.find((o) => o.entityId === ligne.entityId)
    const copie = poche.data?.find((o) => o.entityId === ligne.entityId)
    return oeuvre?.totalCount && copie ? { possedes: copie.ownedNumbers, total: oeuvre.totalCount } : null
  }
  const enPause = (oeuvres.data ?? []).filter((o) => o.collectorStatus === 'PAUSED')
  const tellesQuelles = (oeuvres.data ?? []).filter((o) => o.collectorStatus === 'DROPPED')

  const groupe = (cle: keyof GroupesAAcheter, titre: string, action?: ReactNode) => {
    const contenu = groupes[cle]
    if (contenu.length === 0) return null
    const toutesChoisies = contenu.every((l) => choix.has(cleLigne(l)))
    return (
      <section aria-labelledby={`groupe-${cle}`} className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={`groupe-${cle}`} className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
            {titre}
          </h2>
          {action ??
            (!estInvite && contenu.length > 1 && (
              <button
                type="button"
                className="min-h-11 px-1 text-[13px] font-semibold text-textDim hover:text-textPrimary"
                onClick={() =>
                  setChoix((avant) => {
                    const apres = new Set(avant)
                    for (const l of contenu) {
                      if (toutesChoisies) apres.delete(cleLigne(l))
                      else apres.add(cleLigne(l))
                    }
                    return apres
                  })
                }
              >
                {toutesChoisies ? 'Tout enlever' : 'Tout choisir'}
              </button>
            ))}
        </div>
        <ul className="flex flex-col border-t border-ligneVerre">
          {contenu.map((ligne) => (
            <LigneAAcheter
              key={cleLigne(ligne)}
              ligne={ligne}
              type={typeDe(ligne)}
              raison={raisonDeLaLigne(ligne, cle, aujourdHui, typeDe(ligne)?.label)}
              prix={prixDe(ligne)}
              bande={cle === 'envies' ? null : bandeDe(ligne)}
              choisie={choix.has(cleLigne(ligne))}
              onChoisir={estInvite ? undefined : () => basculer(ligne)}
            />
          ))}
        </ul>
      </section>
    )
  }

  const rien = lignes.length === 0 && enPause.length === 0 && tellesQuelles.length === 0
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 pb-28 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-12">
      {/* The page name for screen readers; the eye reads it from the nav and the group titles. */}
      <h1 className="sr-only">À acheter</h1>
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
          <div className="grid gap-10 xl:grid-cols-2 xl:gap-12">
            <div className="flex min-w-0 flex-col gap-10">
              {groupe('sortis', 'Sortis, pas encore chez toi')}
              {groupe('suite', 'La suite de tes séries')}
            </div>
            <div className="flex min-w-0 flex-col gap-10">
              {groupe('envies', 'Tes envies')}
              {groupe(
                'bientot',
                'Bientôt',
                <Link to="/releases" className="inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-textDim hover:text-textPrimary">
                  Toutes les sorties
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>,
              )}
              {(enPause.length > 0 || tellesQuelles.length > 0) && (
                <section aria-label="Séries que tu ne suis pas en ce moment" className="flex flex-col">
                  <p className="pb-2 text-[13px] text-textDim">Jamais comptées dans tes achats :</p>
                  <div className="border-t border-ligneVerre">
                    <SeriesRepliees statut="PAUSED" series={enPause} lecture={estInvite} />
                    <SeriesRepliees statut="DROPPED" series={tellesQuelles} lecture={estInvite} />
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>

      {/* On a phone the list comes first: the tools wait under it. */}
      <PourAcheterMieux className="flex lg:hidden" />

      {choisies.length > 0 && (
        <BarreChoix
          nombre={choisies.length}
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
