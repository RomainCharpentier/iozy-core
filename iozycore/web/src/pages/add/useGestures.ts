import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { acquireElement } from '@/common/api/purchases'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { useRegister } from '@/common/hooks/useRegister'
import { useWishlist } from '@/common/hooks/useWishlist'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { useToast } from '@/common/lib/toast'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { WorkElementDto } from '@/common/types/api'
import type { Found } from './found'

/**
 * What one can say of a work found: I have it, I want it. `readAt` is when my
 * works were read: until they are read again, a second click on the same work
 * is the end of a double click, not a second copy.
 */
export function useGestures(readAt: number) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const register = useRegister()
  const wishlist = useWishlist()
  const said = useRef({ key: '', readAt: 0 })
  const acquire = useMutation({
    mutationFn: ({ work, element }: { work: Found; element: WorkElementDto }) => acquireElement(work.entityId!, element.key),
    onSuccess: (acquired, { work, element }) =>
      toast(`${work.title} tome ${element.number} : dans ta collection`, annulationAcquisition([acquired], queryClient, toast)),
    onError: (error) => toast(`Impossible de l'ajouter : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })
  const busy = register.isPending || wishlist.isPending || acquire.isPending

  function once(work: Found, act: () => void) {
    if (busy || (said.current.key === work.key && said.current.readAt === readAt)) return
    said.current = { key: work.key, readAt }
    act()
  }
  const again = () => {
    said.current = { key: '', readAt: 0 }
  }

  return {
    busy,
    have: (work: Found, volumes = 1) =>
      once(work, () =>
        register.mutate(
          { work, volumes, rating: null },
          {
            onError: (error) => {
              again()
              toast(`${work.title} n’a pas été ajouté : ${error.message}`)
            },
          },
        ),
      ),
    haveVolume: (work: Found, element: WorkElementDto) => once(work, () => acquire.mutate({ work, element }, { onError: again })),
    want: (work: Found) => {
      const series = collecteParTome(work.type.code)
      const wishes = wishlist.entries.filter((entry) => entry.entityId === work.entityId)
      // Several volumes wished, or a wish that could not be read: which one to take back is a question for its page.
      if (work.entityId && (wishes.length > 1 || (wishes.length === 0 && !!work.mine?.wishedCount))) return navigate(`/entity/${work.entityId}`)
      once(work, () => {
        const [wish] = wishes
        if (wish) {
          return wishlist.remove(wish.id, wish.variantId ? { entityId: wish.entityId, variantId: wish.variantId } : { entityId: wish.entityId }, again)
        }
        // A series is wished by its volumes: the first one starts it.
        const start = series ? { volumeNumber: 1 } : {}
        void wishlist
          .addAsync(
            work.entityId
              ? { entityId: work.entityId, ...start }
              : { entityTypeId: work.type.id, title: work.title, attributes: { ...work.attributes, ...(work.cover && { [COVER_IMAGE_ATTRIBUTE_KEY]: work.cover }) }, ...start },
          )
          .then((added) => added ?? again())
      })
    },
  }
}
