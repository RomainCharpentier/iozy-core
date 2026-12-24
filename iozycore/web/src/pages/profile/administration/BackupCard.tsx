import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, HardDrive } from 'lucide-react'
import { readBackupStatus } from '@/common/api/admin'
import { useNow } from '@/common/hooks/useNow'
import { queryKeys } from '@/common/lib/queryKeys'
import { describeBackup, type BackupLine } from './backup'
import { HealthState } from './HealthState'

const UNREAD: BackupLine = {
  attention: true,
  fact: 'État de la sauvegarde illisible',
  size: null,
  detail: 'Le serveur n’a pas répondu. Recharge la page pour réessayer.',
}

/**
 * The nightly backup in one card (lot 249): when the last good one was made, what it
 * weighs and how many are kept - or what is missing, in the colour that asks for a
 * look. It only reads: no backup is started from here.
 */
export function BackupCard() {
  const query = useQuery({ queryKey: queryKeys.admin.backup, queryFn: readBackupStatus })
  const now = useNow()
  const line = query.data ? describeBackup(query.data, now) : query.isError ? UNREAD : null
  const attention = line?.attention === true
  const unreadable = !query.data || (query.data.configured && !query.data.readable)

  return (
    <div
      aria-busy={line === null}
      className={`flex items-start gap-3 rounded-2xl barre-verre p-4 ring-1 ${attention ? 'ring-warning' : 'ring-ligneVerre'}`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface2 ${attention ? 'text-warning' : 'text-accentText'}`}
      >
        {attention ? <AlertTriangle size={18} aria-hidden /> : <HardDrive size={18} aria-hidden />}
      </span>
      <div className="flex-1">
        <p className="font-medium text-textPrimary">Sauvegarde</p>
        {line ? (
          <>
            <p className="text-sm text-textPrimary">
              <strong className="font-semibold">{line.fact}</strong>
              {line.size && ` · ${line.size}`}
            </p>
            <p className="text-xs text-textDim">{line.detail}</p>
          </>
        ) : (
          <p className="text-sm text-textDim">Lecture…</p>
        )}
      </div>
      {line && <HealthState level={!attention ? 'good' : unreadable ? 'down' : 'watch'} />}
    </div>
  )
}
