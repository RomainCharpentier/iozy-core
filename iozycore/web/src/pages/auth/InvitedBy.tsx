import type { CSSProperties, ReactNode } from 'react'
import { UserPlus } from 'lucide-react'
import { myAvatarAddress, publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'

/** Who made the link, side by side with who opens it: an empty place without an account. */
export function InvitedBy({ pseudo, avatarVersion, me }: { pseudo: string; avatarVersion: number | null; me?: { pseudo: string; avatarVersion?: number | null } | null }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center lg:gap-10">
      <div className="flex justify-center">
        <Face from="-48px" className="z-10 bg-vive text-encreVive ring-6 ring-background">
          <AvatarCompte pseudo={pseudo} src={publicAvatarAddress(pseudo, avatarVersion)} />
        </Face>
        <Face from="48px" className={`-ml-6 lg:-ml-9 ${me ? 'bg-textPrimary text-background' : 'border-2 border-dashed border-textPrimary/35 text-textDim'}`}>
          {me ? <AvatarCompte pseudo={me.pseudo} src={myAvatarAddress(me.avatarVersion)} /> : <UserPlus className="size-11 lg:size-16" strokeWidth={1.75} aria-hidden="true" />}
        </Face>
      </div>
      <h1 className="arrivee font-display text-5xl leading-none font-bold tracking-[-0.04em] text-balance [overflow-wrap:anywhere] text-textPrimary sm:text-6xl lg:text-7xl" style={{ '--i': 6 } as CSSProperties}>
        {pseudo} t’invite
      </h1>
    </div>
  )
}

function Face({ from, className, children }: { from: string; className: string; children: ReactNode }) {
  return (
    <span style={{ '--de': from } as CSSProperties} className={`rencontre relative flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-full font-display text-4xl font-bold sm:size-36 lg:size-52 lg:text-6xl ${className}`}>
      {children}
    </span>
  )
}
