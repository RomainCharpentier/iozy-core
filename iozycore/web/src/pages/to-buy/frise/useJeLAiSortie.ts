import { useMutation, useQueryClient } from '@tanstack/react-query'
import { quickAdd } from '@/common/api/entities'
import { deleteOwnership, listOwnerships } from '@/common/api/ownerships'
import { followWork, listFollowedWorks } from '@/common/api/followedWork'
import { addToWishlist } from '@/common/api/wishlist'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'
import type { ReleaseEntryDto } from '@/common/types/api'

/** "Vinland Saga, Tome 15 · Kurokawa" - the release named in a sentence. */
export function nomDeSortie(entry: Pick<ReleaseEntryDto, 'entityTitle' | 'label'>): string {
  return entry.label ? `${entry.entityTitle}, ${entry.label}` : entry.entityTitle
}

/**
 * "Je l'ai précommandé" on a release the collection does not have yet (lot 215),
 * now a gesture of the panel and never a single tap (lot 251, A-22).
 *
 * <p>The same path as everywhere else: `quick-add` finds the work by its title
 * and its category, and the volume by its number and edition when the release
 * is a volume. A copy of a release still to come IS a pre-order: the calendar
 * then shows it as owned.
 *
 * <h2>Undo puts back the exact state</h2>
 * Quick-add does not name the copy it creates, and it closes the wish of what it
 * acquired. So the copies of the work are read before and after: the new ones are
 * what "Annuler" deletes. A release that was a wish (WANTED) gets its wish back,
 * and a followed work, which owning as a whole stops following, is followed again.
 */
export function useJeLAiSortie() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const annuler = async (entry: ReleaseEntryDto, { creees, suivie }: { creees: string[]; suivie: boolean }) => {
    try {
      for (const id of creees) await deleteOwnership(id)
      if (entry.relation === 'WANTED') {
        await addToWishlist(
          entry.volumeNumber !== null
            ? { entityId: entry.entityId, volumeNumber: entry.volumeNumber, edition: entry.editionName ?? undefined }
            : { entityId: entry.entityId },
        )
      }
      if (suivie) await followWork(entry.entityId)
    } catch (error) {
      toast(`Impossible d'annuler : ${(error as Error).message}`)
    } finally {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
    }
  }

  return useMutation({
    mutationFn: async (entry: ReleaseEntryDto) => {
      const suivie = entry.volumeNumber === null && (await listFollowedWorks()).some((s) => s.entityId === entry.entityId)
      const avant = new Set((await listOwnerships(entry.entityId)).map((o) => o.id))
      const ajout = await quickAdd({
        entityTypeId: entry.entityTypeId,
        title: entry.entityTitle,
        condition: 'NEW',
        volumeNumber: entry.volumeNumber ?? undefined,
        edition: entry.editionName ?? undefined,
      })
      const apres = await listOwnerships(ajout.entityId)
      return { creees: apres.filter((o) => !avant.has(o.id)).map((o) => o.id), suivie }
    },
    onSuccess: (fait, entry) => {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
      toast(`${nomDeSortie(entry)} : précommandé`, { label: 'Annuler', onAction: () => void annuler(entry, fait) })
    },
  })
}
