import { Clock, UserMinus, UserPlus } from 'lucide-react'
import { useAmis } from '@/common/hooks/useAmis'
import type { FriendDto } from '@/common/types/share'

/**
 * The link with the account of this page, and the one gesture that changes it.
 * `siLie`: nothing for a stranger, on a page that must not say the account exists.
 */
export function BoutonAmi({ pseudo, siLie = false }: { pseudo: string; siLie?: boolean }) {
  const { amis, ajouter, retirer } = useAmis()
  if (!amis.data) return null
  const lui = (f: FriendDto) => f.pseudo.toLowerCase() === pseudo.toLowerCase()
  if (siLie && ![...amis.data.friends, ...amis.data.received, ...amis.data.sent].some(lui)) return null
  const occupe = ajouter.isPending || retirer.isPending
  const erreur = ajouter.error ?? retirer.error

  let gestes
  if (amis.data.friends.some(lui)) {
    gestes = (
      <button type="button" disabled={occupe} onClick={() => retirer.mutate(pseudo)} className="btn-secondaire">
        <UserMinus size={16} aria-hidden="true" />
        Retirer de mes amis
      </button>
    )
  } else if (amis.data.received.some(lui)) {
    gestes = (
      <>
        <button type="button" disabled={occupe} onClick={() => ajouter.mutate(pseudo)} className="btn-primaire">
          <UserPlus size={16} aria-hidden="true" />
          Accepter
        </button>
        <button type="button" disabled={occupe} onClick={() => retirer.mutate(pseudo)} className="btn-secondaire">
          Refuser
        </button>
      </>
    )
  } else if (amis.data.sent.some(lui)) {
    gestes = (
      <button type="button" disabled={occupe} onClick={() => retirer.mutate(pseudo)} className="btn-secondaire">
        <Clock size={16} aria-hidden="true" />
        Annuler la demande
      </button>
    )
  } else {
    gestes = (
      <button type="button" disabled={occupe} onClick={() => ajouter.mutate(pseudo)} className="btn-primaire">
        <UserPlus size={16} aria-hidden="true" />
        Ajouter en ami
      </button>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2">{gestes}</div>
      {erreur && (
        <p role="alert" className="text-sm text-dangerText">
          {erreur instanceof Error && erreur.message ? erreur.message : 'Ton compte n’a pas répondu.'}
        </p>
      )}
    </div>
  )
}
