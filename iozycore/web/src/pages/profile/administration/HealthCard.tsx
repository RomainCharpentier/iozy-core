import { useQuery } from '@tanstack/react-query'
import { readInstanceHealth } from '@/common/api/admin'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { describeHealth, type HealthLine } from './health'
import { HealthState } from './HealthState'

const UNREAD: HealthLine[] = [{ label: 'État de l’installation', fact: 'Illisible', level: 'down' }]

/** The state of the instance (F-05), one line each. The backup has its own card above. */
export function HealthCard() {
  const query = useQuery({ queryKey: queryKeys.admin.health, queryFn: readInstanceHealth })
  const now = useNow()
  const lines = query.data ? describeHealth(query.data, now) : query.isError ? UNREAD : null

  return (
    <div aria-busy={lines === null} className="rounded-2xl barre-verre px-4 py-2 ring-1 ring-ligneVerre">
      {lines ? (
        <ul aria-label="État de l’installation" className="divide-y divide-ligneVerre">
          {lines.map(({ label, fact, level }) => (
            <li key={label} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-textPrimary">{label}</p>
                <p className="text-sm text-textDim">{fact}</p>
              </div>
              <HealthState level={level} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-2 text-sm text-textDim">Lecture…</p>
      )}
    </div>
  )
}
