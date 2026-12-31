import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Compte } from '@/common/api/auth'
import { listShowcase, showcaseCoverAddress } from '@/common/api/showcase'
import { mouvementReduit } from '@/common/lib/motion'
import { queryKeys } from '@/common/lib/queryKeys'
import { SHOWCASE, drawingOf, type ShowcaseWork } from './showcase'

const COLUMNS = 11
const ROWS = 6
/** How far each column is pulled up, in cover widths. */
const SHIFTS = [0, 0.8, 0.34, 1.1, 0.55]

/**
 * Covers leaning behind the door, over the whole frame. Decor only: a closed
 * list served by this instance, and drawn here when the server has none.
 */
export function Diagonal() {
  const frame = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const { data: ready, isPending } = useQuery({
    queryKey: queryKeys.showcase,
    queryFn: listShowcase,
    staleTime: Infinity,
    retry: false,
  })

  // Entering takes this page away at once: a copy of the decor lifts off the first screen.
  useLayoutEffect(() => {
    const node = frame.current
    return () => {
      if (node && queryClient.getQueryData<Compte | null>(queryKeys.auth.compte)) liftOff(node)
    }
  }, [queryClient])

  return (
    <div ref={frame} aria-hidden="true" className="diagonale">
      <div className="diagonale__jaquettes">
        {Array.from({ length: COLUMNS }, (_, column) => (
          <div key={column} style={{ '--decalage': SHIFTS[column % SHIFTS.length] } as CSSProperties}>
            {Array.from({ length: ROWS }, (_, row) => {
              const work = SHOWCASE[(column * 7 + row) % SHOWCASE.length]
              return <Cover key={row} work={work} source={isPending ? 'waiting' : ready?.includes(work.key) ? 'server' : 'drawn'} />
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function liftOff(node: HTMLElement) {
  if (mouvementReduit() || typeof node.animate !== 'function') return
  const copy = node.cloneNode(true) as HTMLElement
  copy.classList.add('diagonale--depart')
  document.body.append(copy)
  copy
    .animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6%)' }], {
      duration: 700,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    })
    .finished.catch(() => {})
    .finally(() => copy.remove())
}

const RATIOS = { manga: '2 / 3', game: '3 / 4', board: '1' }

function Cover({ work, source }: { work: ShowcaseWork; source: 'waiting' | 'server' | 'drawn' }) {
  const [broken, setBroken] = useState(false)
  const { ground, ink, motif } = drawingOf(work)
  const drawn = source === 'drawn' || broken
  return (
    <span style={{ aspectRatio: RATIOS[work.kind], background: ground }}>
      {drawn && (
        <>
          <svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice">{MOTIFS[motif](ground, ink)}</svg>
          <b style={{ color: ground, background: ink }}>{work.title}</b>
        </>
      )}
      {source === 'server' && !broken && (
        <img
          src={showcaseCoverAddress(work.key)}
          alt=""
          // The form comes first.
          fetchPriority="low"
          onLoad={(e) => (e.currentTarget.style.opacity = '1')}
          onError={() => setBroken(true)}
        />
      )}
    </span>
  )
}

const MOTIFS: ((ground: string, ink: string) => ReactNode)[] = [
  (_, ink) => <circle cx="50" cy="92" r="32" fill={ink} />,
  (_, ink) => <path d="M0 110 L100 40 V150 H0Z" fill={ink} />,
  (_, ink) => (
    <g fill="none" stroke={ink} strokeWidth="7">
      {[30, 55, 80].map((r) => <circle key={r} cx="50" cy="135" r={r} />)}
    </g>
  ),
  (_, ink) => (
    <g fill={ink}>
      <path d="M0 0H100L0 60Z" />
      <path d="M100 80V150H10Z" />
    </g>
  ),
  (ground, ink) => (
    <g fill={ink}>
      <path d="M50 45 88 83 50 121 12 83Z" />
      <circle cx="50" cy="83" r="13" fill={ground} />
    </g>
  ),
  (ground, ink) => (
    <>
      <path d="M0 95 Q25 70 50 95 T100 95 V150 H0Z" fill={ink} />
      <path d="M0 118 Q25 93 50 118 T100 118 V150 H0Z" fill={ground} opacity=".55" />
      <circle cx="50" cy="66" r="13" fill={ink} />
    </>
  ),
]
