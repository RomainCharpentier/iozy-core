import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Euro } from 'lucide-react'
import { listToBuy } from '@/common/api/purchases'
import { createFriendInvitation } from '@/common/api/friends'
import { myAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { InvitationLink } from '@/common/components/InvitationLink'
import { Jaquette } from '@/common/components/Jaquette'
import { NombreAnime } from '@/common/components/NombreAnime'
import { Rangee, type Objet } from '@/common/components/Rangee'
import { useAuth } from '@/common/hooks/useAuth'
import { NEWCOMER } from '@/common/hooks/useIdees'
import { coverOfLine, dateDeLaLigne, grouperLignes } from '@/common/lib/groupesAAcheter'
import { queryKeys } from '@/common/lib/queryKeys'
import { formatReleaseDate, isoLocal } from '@/common/lib/releaseDate'
import { ReminderButton } from '@/pages/to-buy/frise/ReminderButton'
import type { Reco } from './composeHome'

const SHOWN = 12
/** As many columns as there are cards. */
const ROW = 'grid gap-3 lg:auto-cols-fr lg:grid-flow-col lg:gap-5'

/**
 * The last step of the arrival (lot 533): what the application makes of the
 * works just added. No tour: each card is a page, opened on one's own
 * collection, and a card with nothing true to show stays out.
 */
export function ArrivalEnd({ collection, recos, searchingIdeas }: { collection: Objet[]; recos: Reco[]; searchingIdeas: boolean }) {
  const { compte } = useAuth()
  // The works were added a moment ago: the list kept from before is too old.
  const toBuy = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, staleTime: 0 })
  const { sortis, suite, bientot } = grouperLignes(toBuy.data ?? [], isoLocal(new Date()))
  const missing = [...suite, ...sortis]
  const missingCount = missing.reduce((sum, line) => sum + line.elements.length, 0)
  const next = bientot.filter(dateDeLaLigne).sort((a, b) => dateDeLaLigne(a)!.localeCompare(dateDeLaLigne(b)!))[0]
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
      <Rangee objets={collection.slice(0, SHOWN)} />
      <div role="group" aria-label="Et maintenant" className="flex flex-col gap-3 lg:gap-5">
        {(toBuy.isPending || missingCount > 0 || next) && (
          <div className={ROW}>
            {toBuy.isPending && <div aria-hidden="true" className="squelette h-64 rounded-[1.375rem]" />}
            {missingCount > 0 && (
              <Card turn={6} to="/to-buy" title="Mes manques" side={<Covers covers={missing.map(coverOfLine)} max={4} />}>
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
        <div className={ROW}>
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
              <span className="relative pr-6">
                <Covers covers={collection.map((work) => work.couverture)} max={1} />
                <span className="absolute right-0 bottom-3 flex size-14 items-center justify-center rounded-full bg-textPrimary text-background shadow-lg">
                  <Euro size={26} />
                </span>
              </span>
            }
          />
          <Card
            turn={14}
            to="/profile"
            title="Mon profil et mes amis"
            side={
              <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-background font-display text-3xl font-bold ring-3 ring-textPrimary/20 lg:size-28">
                <AvatarCompte pseudo={compte?.pseudo ?? ''} src={myAvatarAddress(compte?.avatarVersion)} />
              </span>
            }
          >
            <div className="relative z-10">
              <InvitationLink label="Inviter un ami" path="ami" create={createFriendInvitation} />
            </div>
          </Card>
        </div>
      </div>
      {toBuy.isError && <p role="status" className="text-sm text-textDim">Tes manques n’ont pas pu être chargés.</p>}
    </section>
  )
}

/** One page of the application. The whole card opens it; a button inside keeps its own click. */
function Card({ turn, to, title, side, children }: { /** When it takes its place (see `arrivee`, index.css). */ turn: number; to: string; title: string; side?: ReactNode; children?: ReactNode }) {
  return (
    <section style={{ '--i': turn } as CSSProperties} className="arrivee relative flex min-h-44 min-w-0 items-center justify-between gap-5 rounded-[1.375rem] bg-surface p-5 transition-colors hover:bg-surface2 lg:min-h-56 lg:p-7">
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
    </section>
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
