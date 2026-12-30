import { Suspense, useMemo, useState, type ReactNode } from 'react'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useOutlet, useSearchParams } from 'react-router-dom'
import { CalendarDays, ScanBarcode, ShoppingBag, Tag } from 'lucide-react'
import { listEntityTypes } from '@/common/api/entityTypes'
import { fetchPocket, listExclusions, listWorks } from '@/common/api/works'
import { NombreAnime } from '@/common/components/NombreAnime'
import { ChoixCategorie } from '@/common/components/ChoixCategorie'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { Squelette, SqueletteGrille } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { cleLigne } from '@/common/hooks/useJeLAi'
import { montantEstime } from '@/common/lib/couverture'
import { formaterEuros } from '@/common/lib/formats'
import { raisonDeLaLigne } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import type { CollectionSpendingDto, CollectionValueDto, ToBuyElementDto, ToBuyLineDto } from '@/common/types/api'
import { estimerCout } from './coutPourFinir'
import { DialogueEcarter } from './DialogueEcarter'
import { EcartesReplies } from './EcartesReplies'
import { MissingCard } from './MissingCard'
import { missingGroups, type Progress } from './missingGroups'
import { PanneauLateral } from './PanneauLateral'
import { SeriesPanel } from './SeriesPanel'
import { SeriesRepliees } from './SeriesRepliees'
import { useAcheter } from './useAcheter'
import { useArreterDeVouloir } from './useArreterDeVouloir'
import { useEcarter } from './useEcarter'
import { useJeLesAi } from './useJeLesAi'

/**
 * "Mes manques" (owner's mockup, 2026-12-29): one card per series with the
 * next volume to buy, not the hundreds of volumes it lacks. One click
 * registers it; a click on the series opens all it lacks beside the page.
 *
 * <p>"Analyser une annonce" opens in the same kind of panel, at
 * `/to-buy/analyse` (a child route, drawn here from the outlet).
 *
 * <p>The backdrop is the cover of the first series to continue.
 */
export function ListeManques() {
  const { liste, paye, vaut, couts } = useAcheter()
  const { estInvite } = useAuth()
  const stop = useArreterDeVouloir()
  const take = useJeLesAi()
  const { ecarter, reprendre } = useEcarter()
  const outlet = useOutlet()
  const navigate = useNavigate()
  const { search } = useLocation()
  const [params, setParams] = useSearchParams()
  const [today] = useState(() => isoLocal(new Date()))
  const [opened, setOpened] = useState<string | null>(null)
  const [settingAside, setSettingAside] = useState<ToBuyLineDto | null>(null)

  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const works = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks, enabled: !estInvite })
  const pocket = useQuery({ queryKey: queryKeys.works.pocket, queryFn: fetchPocket, enabled: !estInvite })
  const exclusions = useQuery({ queryKey: queryKeys.works.exclusions, queryFn: listExclusions, enabled: !estInvite })

  const everything = useMemo(() => liste.data ?? [], [liste.data])
  // The category with the most to buy first, whatever the universe.
  const countOf = (typeId: string) => everything.filter((l) => l.entityTypeId === typeId).length
  const present = (types.data ?? []).filter((t) => countOf(t.id) > 0).sort((a, b) => countOf(b.id) - countOf(a.id))
  // In the address, as in Collection. A category left empty chooses nothing.
  const category = present.find((t) => t.id === params.get('categorie'))?.id ?? null
  const chooseCategory = (typeId: string | null) => setParams(typeId ? { categorie: typeId } : {}, { replace: true })
  const here = (work: { entityTypeId: string }) => !category || work.entityTypeId === category
  const lines = everything.filter(here)

  const progressOf = (line: ToBuyLineDto): Progress | null => {
    // Of numbered volumes only: a game with two of its expansions is not "2 sur 29".
    if (line.kind === 'WISH' || !line.elements.some((e) => e.number !== null)) return null
    const total = works.data?.find((w) => w.entityId === line.entityId)?.totalCount
    const copy = pocket.data?.find((w) => w.entityId === line.entityId)
    return total && copy ? { owned: copy.ownedNumbers.length, total } : null
  }
  const priceOf = (line: ToBuyLineDto) => estimerCout(line, couts)
  const rows = missingGroups(lines, today, progressOf)
  const onSale = rows.flat().flatMap((group) => (group.reason === 'bientot' ? [] : group.lines))
  const first = (rows.flat().find((group) => group.reason === 'sortis' || group.reason === 'suite') ?? rows[0]?.[0])?.lines[0]
  usePleinCadre(first ? (first.elements[0]?.coverImageUrl ?? first.coverImageUrl) : null)

  const openedLine = lines.find((l) => cleLigne(l) === opened)
  const takeElements = (line: ToBuyLineDto, elements: ToBuyElementDto[]) => {
    // Nothing left to choose: "Annuler" must not open the panel again.
    if (elements.length === line.elements.length) setOpened(null)
    take.mutate({ ...line, elements })
  }

  const setAsideHere = (exclusions.data ?? []).flatMap((e) => {
    const work = works.data?.find((w) => w.entityId === e.entityId)
    return work && here(work) ? [{ ...e, titre: work.title }] : []
  })
  const paused = (works.data ?? []).filter((w) => here(w) && w.collectorStatus === 'PAUSED')
  const dropped = (works.data ?? []).filter((w) => here(w) && w.collectorStatus === 'DROPPED')
  // The progress decides the group: without it, a card would jump from one to the other.
  const loading = liste.isPending || works.isLoading || pocket.isLoading

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3 sm:flex-wrap sm:gap-y-4">
        <h1 className="font-display text-[clamp(2.25rem,3.6vw,3.5rem)] leading-none font-bold tracking-[-0.04em]">Mes manques</h1>
        <nav aria-label="Pour acheter mieux" className="flex shrink-0 gap-2">
          <Tool to="/scan" icon={<ScanBarcode size={18} aria-hidden="true" />} label="Scanner" vivid />
          <Tool to="/to-buy?vue=frise" icon={<CalendarDays size={18} aria-hidden="true" />} label="Calendrier" more=" des sorties" />
          <Tool to={{ pathname: '/to-buy/analyse', search }} icon={<Tag size={18} aria-hidden="true" />} label="Analyser une annonce" />
        </nav>
      </div>

      <ChoixCategorie types={present} choisi={category} onChoisir={chooseCategory} />

      {/* On a phone the money goes after what there is to buy. */}
      <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-x-12 sm:gap-y-5">
        {liste.data && <OnSale lines={onSale} priceOf={priceOf} />}
        {!category && <Worth paid={paye} value={vaut} />}
      </div>

      {liste.isError ? (
        <ErrorBanner message={liste.error.message} />
      ) : loading ? (
        <SqueletteGrille />
      ) : rows.length === 0 ? (
        <EtatVide icone={ShoppingBag} titre="Rien à acheter pour l’instant." />
      ) : (
        rows.map((row) => (
          <div key={row[0].id} className="mt-2 flex flex-wrap gap-x-11 gap-y-8">
            {row.map((group) => (
              <section key={group.id} aria-labelledby={group.id} className={`min-w-0 max-sm:w-full ${row.length === 1 ? 'w-full' : ''}`}>
                <h2 id={group.id} className="mb-3.5 font-display text-bloc font-bold tracking-[-0.03em]">
                  {group.title} <span className="text-lg font-normal text-textDim tabular-nums">{group.lines.length}</span>
                </h2>
                <ul
                  className={`rangee-entree grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5.5 ${row.length === 1 ? 'sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]' : 'sm:flex sm:flex-wrap sm:*:w-44.5'}`}
                >
                  {group.lines.map((line) => (
                    <MissingCard
                      key={cleLigne(line)}
                      line={line}
                      typeLabel={types.data?.find((t) => t.id === line.entityTypeId)?.label ?? ''}
                      reason={raisonDeLaLigne(line, group.reason, today)}
                      price={priceOf(line)}
                      onOpen={() => setOpened(cleLigne(line))}
                      onTake={estInvite || group.reason === 'bientot' || line.elements.length === 0 ? undefined : () => takeElements(line, [line.elements[0]])}
                      onStop={estInvite ? undefined : (arret) => stop.mutate({ ligne: line, arret })}
                      onSetAside={estInvite ? undefined : () => setSettingAside(line)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ))
      )}

      {(paused.length > 0 || dropped.length > 0 || setAsideHere.length > 0) && (
        <div className="mt-4 flex w-full max-w-3xl flex-col">
          <SeriesRepliees statut="PAUSED" series={paused} lecture={estInvite} />
          <SeriesRepliees statut="DROPPED" series={dropped} lecture={estInvite} />
          <EcartesReplies
            ecartes={setAsideHere}
            enCours={reprendre.isPending}
            onReprendre={estInvite ? undefined : (e) => reprendre.mutate([{ entityId: e.entityId, key: e.elementKey }])}
          />
        </div>
      )}

      {openedLine && (
        <SeriesPanel
          line={openedLine}
          progress={progressOf(openedLine)}
          priceOf={priceOf}
          busy={take.isPending}
          onTake={estInvite || !onSale.includes(openedLine) ? undefined : (elements) => takeElements(openedLine, elements)}
          onClose={() => setOpened(null)}
        />
      )}

      {settingAside && (
        <DialogueEcarter
          ligne={settingAside}
          onFermer={() => setSettingAside(null)}
          onEcarter={(keys) => ecarter.mutate({ entityId: settingAside.entityId, titre: settingAside.title, keys })}
        />
      )}

      {outlet && (
        <PanneauLateral titre="Analyser une annonce" fermer="Fermer l’analyse" onFermer={() => navigate({ pathname: '/to-buy', search })}>
          {/* The analysis loads on demand: only the panel waits, not the page. */}
          <Suspense fallback={<Squelette lignes={6} />}>{outlet}</Suspense>
        </PanneauLateral>
      )}
    </div>
  )
}

/** A way to buy better; its icon alone on a phone. */
function Tool({ to, icon, label, more, vivid = false }: { to: string | { pathname: string; search: string }; icon: ReactNode; label: string; more?: string; vivid?: boolean }) {
  return (
    <Link to={to} className={`btn-plat h-11.5 px-5 max-sm:w-11.5 max-sm:px-0 ${vivid ? 'bg-vive text-encreVive hover:bg-vive' : ''}`}>
      {icon}
      <span className="max-sm:sr-only">
        {label}
        {more && <span className="sr-only">{more}</span>}
      </span>
    </Link>
  )
}

/** How many things are on sale and not here yet, and what the ones with a known price cost: a price nobody knows is never guessed. */
function OnSale({ lines, priceOf }: { lines: ToBuyLineDto[]; priceOf: (line: ToBuyLineDto) => { montant: number } | null }) {
  const n = lines.reduce((sum, l) => sum + l.elements.length, 0)
  const priced = lines.filter((l) => priceOf(l) !== null)
  const covered = priced.reduce((sum, l) => sum + l.elements.length, 0)
  const total = Math.round(priced.reduce((sum, l) => sum + (priceOf(l)?.montant ?? 0), 0) * 100) / 100
  return (
    <section aria-label="Pour tout avoir" className="flex items-center gap-5">
      {/* A zero is never written in large type (A-28). */}
      <span className="font-display text-[clamp(3.25rem,5.4vw,4.25rem)] leading-none font-bold tracking-[-0.05em] text-accentText tabular-nums">{n > 0 ? <NombreAnime valeur={n} arrivee dureeMs={700} /> : 'Rien'}</span>{' '}
      <span>
        <span className="font-semibold">en vente, pas encore chez toi</span>{' '}
        {covered > 0 && (
          <span className="block text-sm text-textDim">
            ≈ {formaterEuros(total)}
            {covered < n && ` pour ${covered > 1 ? `les ${covered}` : 'le seul'} au prix connu`}
          </span>
        )}
      </span>
    </section>
  )
}

/** What the collection cost, and what it is worth new and second-hand: known prices only, each saying how many it covers. */
function Worth({ paid, value }: { paid: UseQueryResult<CollectionSpendingDto>; value: UseQueryResult<CollectionValueDto> }) {
  const v = value.data
  const covers = (known: number) => (v && known > 0 && known < v.totalActiveOwnershipCount ? `, prix connu pour ${known} sur ${v.totalActiveOwnershipCount}` : '')
  const worth = (amount: number, known: number) =>
    value.isError ? 'indisponible' : !v ? '…' : known === 0 ? '—' : montantEstime(amount, known, v.totalActiveOwnershipCount)
  const figures = [
    {
      amount: paid.isError ? 'indisponible' : !paid.data ? '…' : paid.data.pricedCount === 0 ? '—' : formaterEuros(paid.data.spent),
      what: `déjà payés${paid.data && paid.data.pricedCount > 0 && paid.data.unpricedCount > 0 ? `, ${paid.data.unpricedCount} sans prix` : ''}`,
    },
    { amount: worth(v?.totalKnownValue ?? 0, v?.pricedOwnershipCount ?? 0), what: `en neuf${covers(v?.pricedOwnershipCount ?? 0)}` },
    { amount: worth(v?.usedKnownValue ?? 0, v?.usedPricedCount ?? 0), what: `en occasion${covers(v?.usedPricedCount ?? 0)}` },
  ]
  return (
    <section aria-label="Ta collection" className="flex flex-wrap gap-x-9 gap-y-3 border-ligneVerre max-sm:order-last max-sm:flex-col max-sm:border-t max-sm:pt-5 sm:border-l sm:pl-9">
      {figures.map(({ amount, what }) => (
        <p key={what}>
          <span className="block font-semibold tabular-nums">{amount}</span> <span className="block text-sm text-textDim">{what}</span>
        </p>
      ))}
    </section>
  )
}
