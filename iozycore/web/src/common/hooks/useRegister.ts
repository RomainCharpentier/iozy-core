import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { quickAdd } from '@/common/api/entities'
import { detailsOeuvre } from '@/common/api/metadata'
import { listOwnerships } from '@/common/api/ownerships'
import { importerDepuisLEtagere } from '@/common/api/shelfImport'
import { listWishlist, type WishlistTarget } from '@/common/api/wishlist'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { invaliderApresEnvie, invaliderApresPossession } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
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
    enabled: work.type.code !== 'MANGA' && Object.keys(ids).length > 0,
    staleTime: Infinity,
    retry: false,
  }
}

/** The first albums of a comic, in one call. Its details are only read when a screen already asked them: the server completes the series. */
function registerAlbums(work: ToRegister, volumes: number, queryClient: QueryClient) {
  const details = queryClient.getQueryData<Record<string, unknown>>(detailsQuery(work).queryKey) ?? {}
  return quickAdd({
    entityTypeId: work.type.id,
    title: work.title,
    condition: 'NEW',
    attributes: { ...details, ...work.attributes, ...(work.cover && { [COVER_IMAGE_ATTRIBUTE_KEY]: work.cover }) },
    volumesUpTo: volumes,
  })
}

/** Writes the work, and says which copies it made: empty when they cannot be told from others. */
export async function registerWork(work: ToRegister, volumes: number, queryClient: QueryClient): Promise<AcquiredDto[]> {
  const { type, title } = work
  if (collecteParTome(type.code)) {
    const wished = new Set((await listWishlist()).map((w) => w.variantId))
    const report = type.code === 'COMIC' ? await registerAlbums(work, volumes, queryClient) : await importerDepuisLEtagere(
      Array.from({ length: volumes }, (_, i) => ({
        seriesTitle: title,
        volumeNumber: i + 1,
        edition: work.edition,
        // They describe the series: the first volume carries them.
        ...(i === 0 && { attributes: work.attributes, coverImageUrl: work.cover ?? undefined }),
      })),
    )
    const entityId = 'entityId' in report ? report.entityId : report.items[0].entityId
    // The volumes are in: a failure here only costs the "Annuler".
    const owned = (await listOwnerships(entityId).catch(() => [])).filter((o) => o.status === 'OWNED')
    // Other copies are there (added elsewhere meanwhile): "Annuler" must not take them.
    if (owned.length !== report.added) return []
    return owned.map((o) => ({ ownershipId: o.id, entityId, variantId: o.variantId, wishRemoved: wished.has(o.variantId) }))
  }
  const query = detailsQuery(work)
  const details = query.enabled ? await queryClient.ensureQueryData(query).catch(() => ({})) : {}
  const added = await quickAdd({
    entityTypeId: type.id,
    title,
    condition: 'NEW',
    attributes: { ...details, ...work.attributes, ...(work.cover && { [COVER_IMAGE_ATTRIBUTE_KEY]: work.cover }) },
  })
  return [{ ownershipId: added.ownershipId, entityId: added.entityId, variantId: added.variantId, wishRemoved: added.wishRemoved }]
}

/** What to wish for a work that may have no page yet. A series is wished by its volumes: the first one starts it. */
export function wishOf({ type, title, attributes, cover }: ToRegister): WishlistTarget {
  return {
    entityTypeId: type.id,
    title,
    attributes: { ...attributes, [COVER_IMAGE_ATTRIBUTE_KEY]: cover },
    ...(collecteParTome(type.code) && { volumeNumber: 1 }),
  }
}

/**
 * One gesture to register a work, with the volumes one has. "Annuler" takes
 * back all of it, and gives back the wishes it closed.
 */
export function useRegister() {
  const queryClient = useQueryClient()
  const toast = useToast()

  return useMutation({
    mutationFn: ({ work, volumes }: { work: ToRegister; volumes: number }) => registerWork(work, volumes, queryClient),
    onSuccess: (acquired, { work }) =>
      toast(`${work.title} ajouté`, acquired.length > 0 ? annulationAcquisition(acquired, queryClient, toast) : undefined),
    onSettled: () => {
      invaliderApresPossession(queryClient)
      invaliderApresEnvie(queryClient)
    },
  })
}
