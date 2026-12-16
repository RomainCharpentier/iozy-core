import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { removeAvatar, setAvatar } from '@/common/api/share'
import type { Compte } from '@/common/api/auth'
import { useErreurDuGeste } from '@/common/hooks/useErreurDuGeste'
import { queryKeys } from '@/common/lib/queryKeys'

/** A phone photo weighs several MB: it leaves already small. The server crops it to a square. */
const COTE_MAX = 1024

async function reduirePhoto(fichier: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return fichier
  try {
    const image = await createImageBitmap(fichier)
    const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * echelle)
    canvas.height = Math.round(image.height * echelle)
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    const reduite = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9))
    return reduite ?? fichier
  } catch {
    // A format the browser cannot draw: the server says if it can read it.
    return fichier
  }
}

/** Add, change or remove the photo of the account. The avatar of the top bar follows at once. */
export function PhotoProfil({ aUnePhoto }: { aUnePhoto: boolean }) {
  const queryClient = useQueryClient()
  const champ = useRef<HTMLInputElement>(null)

  function appliquer(avatarVersion: number | null) {
    queryClient.setQueryData<Compte | null>(queryKeys.auth.compte, (compte) => (compte ? { ...compte, avatarVersion } : compte))
    queryClient.invalidateQueries({ queryKey: queryKeys.mySpace })
  }

  const { erreur, suivi } = useErreurDuGeste()
  const envoyer = useMutation({
    ...suivi,
    mutationFn: async (fichier: File) => setAvatar(await reduirePhoto(fichier)),
    onSuccess: ({ avatarVersion }) => appliquer(avatarVersion),
  })
  const retirer = useMutation({ ...suivi, mutationFn: removeAvatar, onSuccess: () => appliquer(null) })
  const occupe = envoyer.isPending || retirer.isPending

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <input
          ref={champ}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const fichier = event.target.files?.[0]
            event.target.value = ''
            if (fichier) envoyer.mutate(fichier)
          }}
        />
        <button type="button" className="btn-secondaire" disabled={occupe} onClick={() => champ.current?.click()}>
          {envoyer.isPending ? 'Envoi…' : aUnePhoto ? 'Changer la photo' : 'Ajouter une photo'}
        </button>
        {aUnePhoto && (
          <button type="button" className="btn-discret" disabled={occupe} onClick={() => retirer.mutate()}>
            Retirer la photo
          </button>
        )}
      </div>
      {erreur && (
        <p role="alert" className="text-sm text-dangerText">
          {erreur.message || 'Ton compte n’a pas répondu.'}
        </p>
      )}
    </div>
  )
}
