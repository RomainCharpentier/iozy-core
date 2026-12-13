import { Link } from 'react-router-dom'
import { publicAvatarAddress } from '@/common/api/share'
import { AvatarCompte } from '@/common/components/AvatarCompte'
import { useAmis } from '@/common/hooks/useAmis'

/** The friend requests waiting for an answer: nothing at all while there is none. */
export function DemandesAmis({ actif }: { actif: boolean }) {
  const { amis, ajouter, retirer } = useAmis(actif)
  const recues = amis.data?.received ?? []
  if (recues.length === 0) return null
  const occupe = ajouter.isPending || retirer.isPending

  return (
    <section aria-labelledby="accueil-demandes" className="iozy-verre iozy-verre--fort flex flex-col gap-3 rounded-3xl p-5">
      <h2 id="accueil-demandes" className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">
        Demandes d’amis
      </h2>
      <ul className="flex flex-col gap-3">
        {recues.map((ami) => (
          <li key={ami.pseudo} className="flex flex-wrap items-center gap-3">
            <Link to={`/u/${encodeURIComponent(ami.pseudo)}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
              <span className="iozy-teinte flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-vive font-display text-sm font-bold text-encreVive">
                <AvatarCompte pseudo={ami.pseudo} src={publicAvatarAddress(ami.pseudo, ami.avatarVersion)} />
              </span>
              <span className="truncate text-base font-semibold text-textPrimary">{ami.pseudo}</span>
            </Link>
            <button type="button" disabled={occupe} onClick={() => ajouter.mutate(ami.pseudo)} className="btn-primaire">
              Accepter
            </button>
            <button type="button" disabled={occupe} onClick={() => retirer.mutate(ami.pseudo)} className="btn-secondaire">
              Refuser
            </button>
          </li>
        ))}
      </ul>
      {(ajouter.error ?? retirer.error) && (
        <p role="alert" className="text-sm text-dangerText">
          Ta réponse n’a pas été enregistrée.
        </p>
      )}
    </section>
  )
}
