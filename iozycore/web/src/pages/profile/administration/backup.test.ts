/**
 * <b>A backup line that never reassures by default.</b>
 *
 * <p>The worst this line can do is say "Cette nuit, 4 h" about a backup that
 * stopped days ago, or nothing at all when none is set up: the collection would
 * look safe, and nobody would find out before needing it. Each case below is a
 * way of being wrong in silence.
 */
import { describe, expect, it } from 'vitest'
import type { BackupStatus } from '@/common/api/admin'
import { describeBackup, formatSize } from './backup'

/** Local times: the screen reads the backup in the time of the person who looks. */
const at = (month: number, day: number, hour: number, minute = 0) => new Date(2026, month - 1, day, hour, minute)

/** Friday 4 December 2026, 18:02. */
const NOW = at(12, 4, 18, 2)

function status(options: Partial<BackupStatus> = {}): BackupStatus {
  return {
    configured: true,
    readable: true,
    lastSuccess: at(12, 4, 4).toISOString(),
    lastSizeBytes: 48 * 1024 * 1024,
    kept: 14,
    oldest: at(11, 20, 4).toISOString(),
    ...options,
  }
}

describe('a backup that ran last night', () => {
  it('says when, what it weighs, and how far back the copies go', () => {
    expect(describeBackup(status(), NOW)).toEqual({
      attention: false,
      fact: 'Cette nuit, 4 h',
      size: '48 Mo',
      detail: '14 gardées, une par nuit. La plus ancienne : vendredi 20 novembre.',
    })
  })

  it('names the day before as such, and is not late a day after', () => {
    const line = describeBackup(status({ lastSuccess: at(12, 3, 4).toISOString() }), at(12, 4, 5))

    expect(line.fact).toBe('Hier, 4 h')
    expect(line.attention).toBe(false)
  })

  it('gives the minutes of a backup made during the day, after a start-up', () => {
    expect(describeBackup(status({ lastSuccess: at(12, 4, 14, 12).toISOString() }), NOW).fact).toBe(
      'Aujourd’hui, 14 h 12',
    )
  })

  it('says when it is the only one kept so far', () => {
    expect(describeBackup(status({ kept: 1, oldest: at(12, 4, 4).toISOString() }), NOW).detail).toBe(
      'La seule gardée pour l’instant.',
    )
  })
})

describe('a backup that stopped', () => {
  it('counts the nights without one and asks for a look', () => {
    const line = describeBackup(status({ lastSuccess: at(11, 30, 4).toISOString() }), NOW)

    expect(line.attention).toBe(true)
    expect(line.fact).toBe('Lundi 30 novembre, 4 h')
    expect(line.detail).toBe(
      'Rien depuis 4 nuits : le service de sauvegarde ne tourne plus, ou il échoue (guide d’exploitation, § 4). 14 gardées.',
    )
  })

  it('is late as soon as one night is missed', () => {
    const line = describeBackup(status({ lastSuccess: at(12, 3, 4).toISOString() }), at(12, 4, 6, 30))

    expect(line.attention).toBe(true)
    expect(line.detail).toMatch(/^Rien depuis 1 nuit :/)
  })

  it('writes the first of the month as French does, and the year when it is not this one', () => {
    expect(describeBackup(status({ lastSuccess: at(12, 1, 4).toISOString() }), NOW).fact).toBe('Mardi 1er décembre, 4 h')
    expect(describeBackup(status({ lastSuccess: new Date(2025, 11, 31, 4).toISOString() }), NOW).fact).toBe(
      'Mercredi 31 décembre 2025, 4 h',
    )
  })
})

describe('no date to give', () => {
  it('says that no backup is set up here, never a date', () => {
    const line = describeBackup(status({ configured: false, readable: false, lastSuccess: null }), NOW)

    expect(line.attention).toBe(true)
    expect(line.fact).toBe('Aucune sauvegarde réglée ici')
  })

  it('says that the folder cannot be read', () => {
    const line = describeBackup(status({ readable: false, lastSuccess: null }), NOW)

    expect(line.attention).toBe(true)
    expect(line.fact).toBe('Dossier des sauvegardes introuvable')
  })

  it('does not take a file for a backup without the proof that it succeeded', () => {
    const line = describeBackup(status({ lastSuccess: null, kept: 1 }), NOW)

    expect(line.attention).toBe(true)
    expect(line.fact).toBe('Aucune sauvegarde réussie')
  })

  it('asks for a look when the date is there but no file is kept', () => {
    expect(describeBackup(status({ kept: 0, oldest: null, lastSizeBytes: null }), NOW)).toMatchObject({
      attention: true,
      fact: 'Cette nuit, 4 h',
      size: null,
    })
  })
})

describe('formatSize', () => {
  it('writes sizes as French does', () => {
    expect(formatSize(820 * 1024)).toBe('820 Ko')
    expect(formatSize(4.2 * 1024 * 1024)).toBe('4,2 Mo')
    expect(formatSize(48 * 1024 * 1024)).toBe('48 Mo')
    expect(formatSize(1.5 * 1024 * 1024 * 1024)).toBe('1,5 Go')
  })
})
