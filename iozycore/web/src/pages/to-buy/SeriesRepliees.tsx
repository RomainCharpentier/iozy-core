import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { setCollectorStatus } from '@/common/api/works'
import { Jaquette } from '@/common/components/Jaquette'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
import { useToast } from '@/common/lib/toast'
import type { CollectorStatus, WorkProgressDto } from '@/common/types/api'
import { gradientFor } from '@/common/theme/gradient'

const NOMS: Record<Exclude<CollectorStatus, 'ONGOING'>, string> = { PAUSED: 'En pause', DROPPED: 'Telles quelles' }

/**
 * The series one does not follow now (A-19.4): folded at the bottom of
 * "À acheter", never counted in what there is to buy. Each one comes back
 * with "Je reprends"; its missing volumes then join the list.
 */
export function SeriesRepliees({ statut, series, lecture }: { statut: 'PAUSED' | 'DROPPED'; series: WorkProgressDto[]; lecture: boolean }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const reprendre = useMutation({
    mutationFn: (serie: WorkProgressDto) => setCollectorStatus(serie.entityId, 'ONGOING'),
    onSuccess: (_r, serie) => {
      toast(`Tu continues ${serie.title}`, {
        label: 'Annuler',
        onAction: () =>
          setCollectorStatus(serie.entityId, statut).finally(() => {
            invaliderApresPossession(queryClient)
            void queryClient.invalidateQueries({ queryKey: queryKeys.works.all })
          }),
      })
    },
    onError: (error) => toast(`Impossible de la reprendre : ${error.message}`),
    onSettled: () => {
      invaliderApresPossession(queryClient)
      void queryClient.invalidateQueries({ queryKey: queryKeys.works.all })
    },
  })
  if (series.length === 0) return null
  const nom = NOMS[statut]
  return (
    <details className="group border-b border-ligneVerre">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex shrink-0 -space-x-3">
          {series.slice(0, 4).map((s) => (
            <Jaquette key={s.entityId} src={s.coverImageUrl} className="h-10 w-7 rounded-[3px] object-cover ring-2 ring-background" repli={<span className="block h-10 w-7 rounded-[3px] ring-2 ring-background" style={{ background: gradientFor(s.title) }} />} />
          ))}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold text-textPrimary">
            {nom} · {series.length} série{series.length > 1 ? 's' : ''}
          </span>
          <span className="truncate text-secondaire text-textDim">{series.map((s) => s.title).join(', ')}</span>
        </span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-textDim transition group-open:rotate-180" />
      </summary>
      <ul className="flex flex-col pb-2">
        {series.map((s) => (
          <li key={s.entityId} className="flex items-center gap-3 py-2">
            <Link to={`/entity/${s.entityId}`} className="flex min-w-0 flex-1 flex-col rounded-lg">
              <span className="truncate font-semibold text-textPrimary">{s.title}</span>
              <span className="text-secondaire text-textDim">
                {s.totalCount ? `${s.ownedCount} sur ${s.totalCount} chez toi` : `${s.ownedCount} chez toi`}
              </span>
            </Link>
            {!lecture && (
              <button type="button" className="btn-secondaire shrink-0" disabled={reprendre.isPending} onClick={() => reprendre.mutate(s)} aria-label={`Je reprends ${s.title}`}>
                Je reprends
              </button>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
