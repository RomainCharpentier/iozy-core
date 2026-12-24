import type { InstanceHealth, SourceProblem } from '@/common/api/admin'
import { versionCourte } from '@/common/api/version'
import type { ReleaseRefreshOutcome } from '@/common/types/api'
import { formatSize, LATE_AFTER_HOURS, when } from './backup'

/** good: nothing to do; watch: late or limited; down: failed or unreadable; off: not set up, and no source is required. */
export type HealthLevel = 'good' | 'watch' | 'down' | 'off'

export interface HealthLine {
  label: string
  fact: string
  level: HealthLevel
}

const OUTCOMES: Record<ReleaseRefreshOutcome, { level: HealthLevel; detail: string | null }> = {
  COMPLETED: { level: 'good', detail: null },
  PARTIAL: { level: 'watch', detail: 'une source n’a pas répondu' },
  PROVIDER_SILENT: { level: 'watch', detail: 'aucune source n’a répondu' },
  SKIPPED: { level: 'watch', detail: 'sautée, une autre tournait déjà' },
  FAILED: { level: 'down', detail: 'échec' },
  TIMED_OUT: { level: 'down', detail: 'abandonnée, trop longue' },
}

const PROBLEMS: Record<SourceProblem, string> = { KEY_MISSING: 'Clé absente', QUOTA_REACHED: 'Quota épuisé' }

const unread = (label: string): HealthLine => ({ label, fact: 'Illisible', level: 'down' })

/** The lines of the instance. A line the server could not read says so, and hides no other. */
export function describeHealth(health: InstanceHealth, now: Date): HealthLine[] {
  const { accounts, covers, sources } = health
  return [
    releasesLine(health.releases, now),
    { label: 'Version', fact: versionCourte(health.version), level: 'good' },
    accounts === null ? unread('Nombre de comptes') : { label: 'Nombre de comptes', fact: String(accounts), level: 'good' },
    coversLine(covers),
    ...(sources === null
      ? [unread('Sources')]
      : sources.map(({ name, problem }): HealthLine => ({
          label: name,
          fact: problem ? PROBLEMS[problem] : 'Réglée',
          level: problem === 'KEY_MISSING' ? 'off' : problem ? 'watch' : 'good',
        }))),
  ]
}

function releasesLine(releases: InstanceHealth['releases'], now: Date): HealthLine {
  const label = 'Mise à jour des sorties'
  if (releases === null) return unread(label)
  if (releases.finishedAt === null || releases.outcome === null) {
    return { label, fact: releases.scheduled ? 'Aucune pour l’instant' : 'Désactivée', level: 'watch' }
  }
  const finished = new Date(releases.finishedAt)
  const { level, detail } = OUTCOMES[releases.outcome]
  const late = releases.scheduled && (now.getTime() - finished.getTime()) / 3_600_000 > LATE_AFTER_HOURS
  return {
    label,
    fact: [when(finished, now), detail].filter(Boolean).join(' · '),
    level: late && level === 'good' ? 'watch' : level,
  }
}

function coversLine(covers: InstanceHealth['covers']): HealthLine {
  const label = 'Jaquettes gardées'
  if (covers === null) return unread(label)
  if (covers.bytes === null) return { label, fact: 'Dossier non accessible en écriture', level: 'watch' }
  return { label, fact: covers.bytes === 0 ? 'Aucune' : formatSize(covers.bytes), level: 'good' }
}
