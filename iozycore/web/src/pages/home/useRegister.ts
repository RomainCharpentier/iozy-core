import { useMutation, useQueryClient } from '@tanstack/react-query'
import { quickAdd } from '@/common/api/entities'
import { deleteExperience, recordExperience } from '@/common/api/experiences'
import { detailsOeuvre } from '@/common/api/metadata'
import { listOwnerships } from '@/common/api/ownerships'
import { importerDepuisLEtagere } from '@/common/api/shelfImport'
import { listWishlist } from '@/common/api/wishlist'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { doneFirst } from '@/common/lib/experiences'
import { invaliderApresEnvie, invaliderApresExperience, invaliderApresPossession } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { identifiantsSource } from '@/common/lib/sourceDetails'
import { useToast } from '@/common/lib/toast'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { AcquiredDto, EntityTypeDto } from '@/common/types/api'

/** A work about to enter the collection: from the catalogue, or from a source. */
export interface ToRegister {
  title: string
  type: EntityTypeDto
  cover: string | null
  attributes: Record<string, unknown>
  /** The edition the catalogue knows best, for a series. */
  edition?: string
}

/** What the search of a source leaves out: a board game's cover, players and designers. */
export function detailsQuery(work: ToRegister) {
  const ids = identifiantsSource(work.attributes)
  return {
    queryKey: queryKeys.metadata.details(work.type.id, JSON.stringify(ids)),
    queryFn: () => detailsOeuvre(work.type.id, ids),
    enabled: !collecteParTome(work.type.code) && Object.keys(ids).length > 0,
    staleTime: Infinity,
    retry: false,
  }
}

/**
 * One gesture to register a work: the volumes one has, and one's rating.
 * "Annuler" takes back all of it, and gives back the wishes it closed.
 */
export function useRegister() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: async ({ work, volumes, rating }: { work: ToRegister; volumes: number; rating: number | null }) => {
      const { type, title } = work
      let entityId: string
      let acquired: AcquiredDto[]
      if (collecteParTome(type.code)) {
        const wished = new Set((await listWishlist()).map((w) => w.variantId))
        const report = await importerDepuisLEtagere(
          Array.from({ length: volumes }, (_, i) => ({
            seriesTitle: title,
            volumeNumber: i + 1,
            edition: work.edition,
            // They describe the series: the first volume carries them.
            ...(i === 0 && { attributes: work.attributes, coverImageUrl: work.cover ?? undefined }),
          })),
        )
        entityId = report.items[0].entityId
        // The volumes are in: a failure here only costs the "Annuler".
        const owned = (await listOwnerships(entityId).catch(() => [])).filter((o) => o.status === 'OWNED')
        // Other copies are there (added elsewhere meanwhile): "Annuler" must not take them.
        acquired =
          owned.length === report.added
            ? owned.map((o) => ({ ownershipId: o.id, entityId, variantId: o.variantId, wishRemoved: wished.has(o.variantId) }))
            : []
      } else {
        const query = detailsQuery(work)
        const details = query.enabled ? await queryClient.ensureQueryData(query).catch(() => ({})) : {}
        const added = await quickAdd({
          entityTypeId: type.id,
          title,
          condition: 'NEW',
          attributes: { ...details, ...work.attributes, ...(work.cover && { [COVER_IMAGE_ATTRIBUTE_KEY]: work.cover }) },
        })
        entityId = added.entityId
        acquired = [{ ownershipId: added.ownershipId, entityId, variantId: added.variantId, wishRemoved: added.wishRemoved }]
      }
      let experienceId: string | null = null
      let ratingError: string | null = null
      if (rating !== null) {
        try {
          const lived = await recordExperience({ entityId, experienceType: doneFirst(type.allowedExperienceTypes)[0], occurredAt: isoLocal(new Date()), rating, shared: false })
          experienceId = lived.id
        } catch (error) {
          // The work is in: only its rating is missing.
          ratingError = (error as Error).message
        }
      }
      return { acquired, experienceId, ratingError }
    },
    onSuccess: ({ acquired, experienceId, ratingError }, { work }) => {
      const undo = annulationAcquisition(acquired, queryClient, toast, () => {
        if (!experienceId) return
        deleteExperience(experienceId)
          .catch((error: Error) => toast(`La note n’a pas été retirée : ${error.message}`))
          .finally(() => invaliderApresExperience(queryClient))
      })
      toast(ratingError ? `${work.title} ajouté, sans sa note : ${ratingError}` : `${work.title} ajouté`, acquired.length > 0 ? undo : undefined)
    },
    onSettled: () => {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
      invaliderApresExperience(queryClient)
    },
  })
}
