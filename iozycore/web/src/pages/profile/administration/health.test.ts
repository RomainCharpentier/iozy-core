/** A state that reassures by mistake is the one failure nobody would notice. */
import { describe, expect, it } from 'vitest'
import type { InstanceHealth } from '@/common/api/admin'
import { describeHealth } from './health'

const NOW = new Date(2026, 11, 4, 18, 2)

function lines(options: Partial<InstanceHealth> = {}) {
  const all = describeHealth(
    {
      version: '1.3.1',
      releases: { scheduled: true, finishedAt: new Date(2026, 11, 4, 4, 31).toISOString(), outcome: 'COMPLETED' },
      accounts: 3,
      covers: { bytes: 48 * 1024 * 1024 },
      sources: [{ name: 'BnF', problem: null }],
      ...options,
    },
    NOW,
  )
  return Object.fromEntries(all.map(({ label, fact, level }) => [label, { fact, level }]))
}

describe('describeHealth', () => {
  it('says each line when all is well', () => {
    expect(lines()).toEqual({
      'Mise à jour des sorties': { fact: 'Cette nuit, 4 h 31', level: 'good' },
      Version: { fact: '1.3.1', level: 'good' },
      'Nombre de comptes': { fact: '3', level: 'good' },
      'Jaquettes gardées': { fact: '48 Mo', level: 'good' },
      BnF: { fact: 'Réglée', level: 'good' },
    })
  })

  it('keeps the other lines when some cannot be read', () => {
    const read = lines({ releases: null, accounts: null, covers: null, sources: null })

    for (const label of ['Mise à jour des sorties', 'Nombre de comptes', 'Jaquettes gardées', 'Sources']) {
      expect(read[label]).toEqual({ fact: 'Illisible', level: 'down' })
    }
    expect(read.Version.level).toBe('good')
  })

  it('tells a failed pass, a late one, and none at all', () => {
    const releases = (finishedAt: Date | null, outcome: 'COMPLETED' | 'FAILED' | null, scheduled = true) =>
      lines({ releases: { scheduled, finishedAt: finishedAt?.toISOString() ?? null, outcome } })['Mise à jour des sorties']

    expect(releases(new Date(2026, 11, 4, 4, 31), 'FAILED')).toEqual({ fact: 'Cette nuit, 4 h 31 · échec', level: 'down' })
    expect(releases(new Date(2026, 11, 2, 4, 31), 'COMPLETED').level).toBe('watch')
    expect(releases(new Date(2026, 11, 2, 4, 31), 'COMPLETED', false).level).toBe('good')
    expect(releases(null, null)).toEqual({ fact: 'Aucune pour l’instant', level: 'watch' })
    expect(releases(null, null, false)).toEqual({ fact: 'Désactivée', level: 'watch' })
  })

  it('names what is wrong with a source, and covers that are not kept', () => {
    const read = lines({
      covers: { bytes: null },
      sources: [
        { name: 'IGDB', problem: 'KEY_MISSING' },
        { name: 'Google Books', problem: 'QUOTA_REACHED' },
      ],
    })

    expect(read.IGDB).toEqual({ fact: 'Clé absente', level: 'off' })
    expect(read['Google Books']).toEqual({ fact: 'Quota épuisé', level: 'watch' })
    expect(read['Jaquettes gardées'].level).toBe('watch')
  })
})
