import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import type { SharedSpaceDto } from '@/common/types/share'
import { showsNothing } from '@/common/lib/espacePartage'
import { partAt } from '@/common/lib/profileParts'
import { ProfileHeader } from '@/common/components/profile/ProfileHeader'
import { ProfileOverview } from '@/common/components/profile/ProfileOverview'
import { ProfilePartView } from '@/common/components/profile/ProfilePartView'

/**
 * The profile of an account, the same for its owner (on Profil) and for anyone
 * (at /u/pseudo).
 *
 * <h2>Who, then where to go (2026-12-15)</h2>
 * Chosen by the owner after the "journal" page proved too long: the photo and
 * the name in the middle, the figures as the menu, the favorites large, then a
 * taste of each part. A part is whole at its own address, so it can be shared.
 *
 * <h2>A cover opens the work (2026-12-12)</h2>
 * For anyone signed in (`lienFiche`), each cover leads to the page of the work
 * in the shared catalog, which shows the data of the one who reads it, never
 * the prices or notes of the profile's owner. A visitor without an account has
 * no such page: their covers stay still. What arrives is already filtered by
 * the server.
 */
export function EspacePartage({
  pseudo,
  data,
  avatar,
  base,
  lienFiche = false,
  actions,
}: {
  pseudo: string
  data: SharedSpaceDto
  /** The address of the photo, null without one. */
  avatar: string | null
  /** The address of the page itself: its parts come under it. */
  base: string
  /** Whether the covers open the page of their work: only for someone signed in. */
  lienFiche?: boolean
  /** The gestures toward this account (ask to be friends...), or the first one of an empty profile. */
  actions?: ReactNode
}) {
  const { partie, nom } = useParams<{ partie?: string; nom?: string }>()
  // An address that names nothing (a category since emptied) shows the overview.
  const part = partie ? partAt(data, partie, nom) : null

  return (
    <div className={`@container flex flex-col gap-8 ${showsNothing(data) ? 'min-h-[68vh] justify-center' : ''}`}>
      <ProfileHeader pseudo={pseudo} data={data} avatar={avatar} base={base} open={part?.key ?? null} actions={actions} />
      {part ? (
        <ProfilePartView part={part} data={data} base={base} linked={lienFiche} />
      ) : (
        <ProfileOverview data={data} base={base} linked={lienFiche} />
      )}
    </div>
  )
}
