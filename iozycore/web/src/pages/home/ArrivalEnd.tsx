import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Euro } from 'lucide-react'
import { listToBuy } from '@/common/api/purchases'
import { createFriendInvitation } from '@/common/api/friends'
import { myAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { InvitationLink } from '@/common/components/InvitationLink'
import { Jaquette } from '@/common/components/Jaquette'
import { Couverture } from '@/common/components/Tuile'
import { NombreAnime } from '@/common/components/NombreAnime'
import { Rangee, type Objet } from '@/common/components/Rangee'
import { useAuth } from '@/common/hooks/useAuth'
import { NEWCOMER } from '@/common/hooks/useIdees'
import { coverOfLine, dateDeLaLigne, grouperLignes } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { formatReleaseDate, isoLocal } from '@/common/lib/releaseDate'
import { ReminderButton } from '@/common/components/ReminderButton'
import type { ToBuyLineDto } from '@/common/types/api'
import type { Reco } from './composeHome'

const SHOWN = 12
/** As many columns as there are cards. */
const ROW = 'grid gap-3 lg:auto-cols-fr lg:grid-flow-col lg:gap-5'
/** Up to here the works are shown large, beside the cards: a short row would leave the page empty. */
const FEW = 6
/** The series of "Mes manques" shown with the numbers of their missing volumes. */
const SERIES = 3
/** More than one line can hold: the rest is cut. */
const NUMBERS = 30

/**
 * The last step of the arrival (lot 533): what the application makes of the
 * works just added. No tour: each card is a page, opened on one's own
 * collection, and a card with nothing true to show stays out.
 */
export function ArrivalEnd({ collection, recos, searchingIdeas }: { collection: Objet[]; recos: Reco[]; searchingIdeas: boolean }) {
  const { compte } = useAuth()
  // The works were added a moment ago: the list kept from before is too old.
  const toBuy = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, staleTime: 0 })
  const [today] = useState(() => isoLocal(new Date()))
  const { sortis, suite, bientot } = grouperLignes(toBuy.data ?? [], today)
  const missing = [...suite, ...sortis]
  const missingCount = missing.reduce((sum, line) => sum + line.elements.length, 0)
  const numbered = missing.filter((line) => line.elements.some((element) => element.number !== null)).slice(0, SERIES)
  const next = bientot.filter(dateDeLaLigne).sort((a, b) => dateDeLaLigne(a)!.localeCompare(dateDeLaLigne(b)!))[0]
  const few = collection.length <= FEW
  const ideas = recos.filter((reco) => reco.imageUrl)

  return (
    <section aria-label="Ton arrivée" className="flex flex-col gap-8 lg:gap-10">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <h1 tabIndex={-1} className="arrivee font-display text-[clamp(2.5rem,4.6vw,4.75rem)] leading-none font-bold tracking-[-0.04em] text-balance outline-none">
          <NombreAnime valeur={collection.length} arrivee /> {collection.length > 1 ? 'œuvres' : 'œuvre'} chez toi
        </h1>
        {/* Too few works for the ideas: the home page would ask the same question again. */}
        <Link to={collection.length < NEWCOMER ? '/collection' : '/'} className="btn-primaire min-h-13 px-7 text-base">
          Entrer
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className={few ? 'grid gap-8 xl:grid-cols-[auto_minmax(0,1fr)] xl:items-center xl:gap-12' : 'contents'}>
      {few ? (
        <ul aria-label="Tes œuvres" className="flex px-2">
          {collection.map((work, i) => (
            <li key={work.cle} className={`arrivee ${i > 0 ? 'ml-[calc(8.5rem/var(--behind)-11.2rem)] xl:ml-[calc(13rem/var(--behind)-23.8rem)]' : ''}`} style={{ '--i': 2 + i * 2, '--behind': Math.max(2, collection.length - 1), zIndex: collection.length - i } as CSSProperties}>
              <Link to={work.lien} aria-label={work.titre} className="block transition-transform hover:-translate-y-1.5 motion-reduce:transition-none">
                <Couverture objet={work} aspect="aspect-[7/10]" className="h-64 rounded-xl shadow-2xl xl:h-[34rem]" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Rangee objets={collection.slice(0, SHOWN)} />
      )}
      <div role="group" aria-label="Et maintenant" className="flex flex-col gap-3 lg:gap-5">
        {(toBuy.isPending || missingCount > 0 || next) && (
          <div className={ROW}>
            {toBuy.isPending && <div aria-hidden="true" className="squelette h-64 rounded-[1.375rem]" />}
            {missingCount > 0 && (
              <Card turn={6} to="/to-buy" title="Mes manques" side={numbered.length === 0 && <Covers covers={missing.map(coverOfLine)} max={4} />} below={numbered.length > 0 && <MissingNumbers lines={numbered} />}>
                <p className="font-display text-[clamp(3.5rem,6vw,6rem)] leading-none font-bold tracking-[-0.05em] tabular-nums">
                  <NombreAnime valeur={missingCount} arrivee />
                </p>
              </Card>
            )}
            {next && (
              <Card turn={8} to="/to-buy?vue=frise" title="Prochaine sortie" side={<Covers covers={[coverOfLine(next)]} max={1} />}>
                <p className="text-lg font-semibold">
                  {[next.title, next.elements[0]?.label].filter(Boolean).join(' · ')}{' '}
                  <span className="block font-normal text-textDim">{formatReleaseDate(dateDeLaLigne(next))}</span>
                </p>
                {/* Above the link that covers the card. */}
                <div className="relative z-10 flex flex-col gap-2 empty:hidden">
                  <ReminderButton />
                </div>
              </Card>
            )}
          </div>
        )}
        <div className={few ? 'grid flex-1 gap-3 lg:gap-5' : ROW}>
          {ideas.length > 0 ? (
            <Card turn={10} to="/" title="Pour toi" side={<Covers covers={ideas.map((idea) => idea.imageUrl)} max={3} />} />
          ) : (
            searchingIdeas && (
              <Card turn={10} to="/" title="Pour toi">
                <p className="text-textDim" aria-live="polite">
                  Recherche d’idées…
                </p>
              </Card>
            )
          )}
          <Card
            turn={12}
            to="/purchase-analysis"
            title="Analyser une annonce"
            side={
              <span className="flex size-20 items-center justify-center rounded-full bg-textPrimary text-background lg:size-24">
                <Euro className="size-9 lg:size-11" />
              </span>
            }
          />
          <Card
            turn={14}
            to="/profile"
            title="Mon profil et mes amis"
            side={
              <span className="flex size-20 items-center justify-center overflow-hidden rounded-full bg-background font-display text-2xl font-bold ring-3 ring-textPrimary/20 lg:size-24 lg:text-3xl">
                <AvatarCompte pseudo={compte?.pseudo ?? ''} src={myAvatarAddress(compte?.avatarVersion)} />
              </span>
            }
            below={
              // Above the link that covers the card.
              <div className="relative z-10">
                <InvitationLink label="Inviter un ami" path="ami" create={createFriendInvitation} />
              </div>
            }
          />
        </div>
      </div>
      </div>
      {toBuy.isError && <p role="status" className="text-sm text-textDim">Tes manques n’ont pas pu être chargés.</p>}
    </section>
  )
}

/** One page of the application. The whole card opens it; a button inside keeps its own click. */
function Card({ turn, to, title, side, below, children }: { /** When it takes its place (see `arrivee`, index.css). */ turn: number; to: string; title: string; side?: ReactNode; /** The whole width of the card, under the rest. */ below?: ReactNode; children?: ReactNode }) {
  return (
    <section style={{ '--i': turn } as CSSProperties} className="arrivee relative flex min-h-36 min-w-0 flex-col justify-center gap-4 rounded-[1.375rem] bg-surface p-5 transition-colors hover:bg-surface2 lg:min-h-44 lg:p-7">
      <div className="flex items-center justify-between gap-5">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h2 className="font-display text-2xl leading-tight font-bold tracking-[-0.03em] text-balance">
          <Link to={to} className="after:absolute after:inset-0 after:rounded-[1.375rem] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2">
            {title}
          </Link>
        </h2>
        {children}
      </div>
      {side && (
        <span aria-hidden="true" className="flex shrink-0">
          {side}
        </span>
      )}
      </div>
      {below}
    </section>
  )
}

/** What is missing, series by series: one small volume per number, on one line that fades where it goes on. */
function MissingNumbers({ lines }: { lines: ToBuyLineDto[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {lines.map((line) => (
        <li key={line.entityId} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
          <span className="truncate font-semibold sm:w-36 sm:shrink-0 2xl:w-60">{line.title}</span>
          <span className="flex min-w-0 gap-1.5 overflow-hidden mask-r-from-[calc(100%-4rem)] sm:flex-1">
            {line.elements
              .filter((element) => element.number !== null)
              .slice(0, NUMBERS)
              .map((element) => (
                <span key={element.key} className="flex h-11 w-8 shrink-0 items-center justify-center rounded-sm bg-textPrimary/10 text-sm font-semibold tabular-nums">
                  {element.number}
                </span>
              ))}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** A few covers, each one a little over the one before. */
function Covers({ covers, max }: { covers: (string | null)[]; max: number }) {
  const shown = covers.filter((cover) => cover !== null).slice(0, max)
  return shown.map((cover, i) => (
    <span
      key={cover}
      className={`block aspect-[7/10] overflow-hidden rounded-md bg-surface2 shadow-lg ${max === 1 ? 'w-24 lg:w-28' : 'w-18 lg:w-24'} ${i > 0 ? '-ml-9 lg:-ml-12' : ''}`}
    >
      <Jaquette src={cover} className="h-full w-full object-cover" repli={null} />
    </span>
  ))
}
