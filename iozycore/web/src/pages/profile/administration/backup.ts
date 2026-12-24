import type { BackupStatus } from '@/common/api/admin'
import { formaterDecimal } from '@/common/lib/formats'

/**
 * The nightly backup, said in one line (lot 249).
 *
 * <h2>What can be said, and what cannot</h2>
 * The server reads the backup folder (see BackupStatusReader): when the last good
 * backup was made, what the newest one weighs, how many are kept. It cannot tell a
 * failed night from a night when the service did not run - the backup service writes
 * nothing when it fails. So a late backup is said as "nothing since N nights", which
 * is true in both cases, never as a cause the screen does not know.
 *
 * <h2>Never a reassuring line by default</h2>
 * No folder set, a folder that cannot be read, no backup that ever succeeded: each is
 * said as such, and asks for a look. A date only shows when a backup proved itself.
 */

/** The backup runs once a night: past this, at least one night was missed. */
export const LATE_AFTER_HOURS = 26

export interface BackupLine {
  /** Something needs a look: nothing set up, nothing that succeeded, or a missed night. */
  attention: boolean
  /** In bold: when the last good backup was made, or what is missing. */
  fact: string
  /** After the fact: what the newest backup weighs. */
  size: string | null
  /** The line below, smaller. */
  detail: string
}

export function describeBackup(status: BackupStatus, now: Date): BackupLine {
  if (!status.configured) {
    return {
      attention: true,
      fact: 'Aucune sauvegarde réglée ici',
      size: null,
      detail:
        'Une panne du disque emporterait toutes les collections. La pile du NAS en fait une chaque nuit (guide d’exploitation, § 4).',
    }
  }
  if (!status.readable) {
    return {
      attention: true,
      fact: 'Dossier des sauvegardes introuvable',
      size: null,
      detail: 'Il est réglé, mais l’app ne le lit pas : la date de la dernière sauvegarde n’est pas connue.',
    }
  }
  if (!status.lastSuccess) {
    return {
      attention: true,
      fact: 'Aucune sauvegarde réussie',
      size: null,
      detail: 'La première se fait au démarrage du service de sauvegarde, puis une chaque nuit.',
    }
  }

  const last = new Date(status.lastSuccess)
  const fact = when(last, now)
  const size = status.lastSizeBytes === null ? null : formatSize(status.lastSizeBytes)
  const hours = (now.getTime() - last.getTime()) / 3_600_000
  if (hours > LATE_AFTER_HOURS) {
    const nights = Math.floor(hours / 24)
    return {
      attention: true,
      fact,
      size,
      detail: `Rien depuis ${nights} ${nights > 1 ? 'nuits' : 'nuit'} : le service de sauvegarde ne tourne plus, ou il échoue (guide d’exploitation, § 4). ${kept(status.kept)}`,
    }
  }
  if (status.kept === 0) {
    return { attention: true, fact, size, detail: 'Mais aucun fichier de sauvegarde n’est gardé dans le dossier.' }
  }
  return {
    attention: false,
    fact,
    size,
    detail:
      status.kept === 1 || status.oldest === null
        ? 'La seule gardée pour l’instant.'
        : `${status.kept} gardées, une par nuit. La plus ancienne : ${longDate(new Date(status.oldest), now)}.`,
  }
}

function kept(count: number): string {
  return count === 1 ? '1 gardée.' : `${count} gardées.`
}

/** "48 Mo", "4,2 Mo", "820 Ko", "1,5 Go". */
export function formatSize(bytes: number): string {
  const mega = bytes / (1024 * 1024)
  if (mega < 1) return `${Math.max(1, Math.round(bytes / 1024))} Ko`
  if (mega < 10) return `${formaterDecimal(mega)} Mo`
  if (mega < 1024) return `${Math.round(mega)} Mo`
  return `${formaterDecimal(mega / 1024)} Go`
}

/** "Cette nuit, 4 h", "Aujourd’hui, 14 h 12", "Hier, 4 h", "Lundi 30 novembre, 4 h". */
export function when(last: Date, now: Date): string {
  const hour = last.getMinutes() === 0 ? `${last.getHours()} h` : `${last.getHours()} h ${String(last.getMinutes()).padStart(2, '0')}`
  if (sameDay(last, now)) return last.getHours() < 7 ? `Cette nuit, ${hour}` : `Aujourd’hui, ${hour}`
  if (sameDay(last, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return `Hier, ${hour}`
  const date = longDate(last, now)
  return `${date.charAt(0).toUpperCase()}${date.slice(1)}, ${hour}`
}

const WEEKDAY = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' })
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long' })

/** "vendredi 20 novembre", "mardi 1er décembre", with the year when it is not this one. */
function longDate(date: Date, now: Date): string {
  const day = date.getDate() === 1 ? '1er' : String(date.getDate())
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`
  return `${WEEKDAY.format(date)} ${day} ${MONTH.format(date)}${year}`
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
