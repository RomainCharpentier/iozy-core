import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'

/** The face and the name of who made the link. */
export function InvitedBy({ pseudo, avatarVersion }: { pseudo: string; avatarVersion: number | null }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface font-display text-4xl font-bold text-textPrimary ring-4 ring-textPrimary">
        <AvatarCompte pseudo={pseudo} src={publicAvatarAddress(pseudo, avatarVersion)} />
      </span>
      <h1 className="font-display text-4xl leading-tight font-bold tracking-[-0.03em] [overflow-wrap:anywhere] text-textPrimary">{pseudo} t’invite</h1>
    </div>
  )
}
