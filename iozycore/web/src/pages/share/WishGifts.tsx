import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Gift } from 'lucide-react'
import { setGift } from '@/common/api/friends'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { TexteCoupe } from '@/common/components/TexteCoupe'
import { useToast } from '@/common/lib/toast'
import { queryKeys } from '@/common/lib/queryKeys'
import type { GiftDto } from '@/common/types/share'

/** What a friend finds under a wish of this page: "Je l'offre", or who already does; volume by volume. */
export function WishGifts({ pseudo, gifts }: { pseudo: string; gifts: GiftDto[] }) {
  return gifts.map((gift) => <WishGift key={gift.wishId} pseudo={pseudo} gift={gift} />)
}

function WishGift({ pseudo, gift }: { pseudo: string; gift: GiftDto }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const give = useMutation({
    mutationFn: () => setGift(pseudo, gift.wishId, !gift.mine),
    // After a refusal too: someone else took it, and the list says who.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.friendGifts(pseudo) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.publicProfile(pseudo) })
    },
    // A message of the app: this button may leave with the wish.
    onError: (error) => toast(error.message || 'Ton compte n’a pas répondu.'),
  })

  // "Tome 3 — Ki-oon" (VariantLabels, on the server), on two lines: a cover is too narrow for one.
  const [volume, edition] = gift.label?.split(' — ') ?? []

  if (gift.giver && !gift.mine) {
    return (
      <p title={gift.label ?? undefined} className="flex min-h-11 items-center gap-1.5 text-mention text-textDim">
        <span aria-hidden="true" className="iozy-teinte flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive text-[10px] font-bold text-encreVive">
          <AvatarCompte pseudo={gift.giver.pseudo} src={publicAvatarAddress(gift.giver.pseudo, gift.giver.avatarVersion)} />
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate">{volume ?? 'Offert'}</span>
          <TexteCoupe as="span" texte={`par ${gift.giver.pseudo}`} className="truncate" />
        </span>
      </p>
    )
  }
  const Icon = gift.mine ? Check : Gift
  return (
    <button
      type="button"
      aria-pressed={gift.mine}
      title={gift.label ?? undefined}
      aria-label={gift.label ? `J’offre : ${gift.label}` : undefined}
      disabled={give.isPending}
      onClick={() => give.mutate()}
      className={`${gift.mine ? 'btn-primaire' : 'btn-secondaire'} mt-1.5 w-full min-w-0 px-2`}
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="truncate">{volume ?? 'Je l’offre'}</span>
        {edition && <span className="truncate text-mention font-normal">{edition}</span>}
      </span>
    </button>
  )
}
