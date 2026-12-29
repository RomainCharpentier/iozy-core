import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Users } from 'lucide-react'
import { deleteExperience, recordExperience, updateExperience } from '@/common/api/experiences'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { doneFirst, myReviewOf } from '@/common/lib/experiences'
import { invaliderApresExperience } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { useToast } from '@/common/lib/toast'
import type { ExperienceResponse } from '@/common/types/api'
import { ShareWithFriends } from './ShareWithFriends'

const NOTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

const today = () => isoLocal(new Date())

interface Avis {
  rating: number | null
  comment: string | null
  shared: boolean
}

/**
 * My rating out of 10 and my review of the whole work (owner, 2026-12-29): a thin
 * line under the title, saved at the click. It writes on the experience that
 * already carries them (see myReviewOf); another reading, or one volume, is noted in the panel.
 */
export function MonAvis({ entityId, types, experiences }: { entityId: string; types: string[]; experiences: ExperienceResponse[] }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const mine = myReviewOf(experiences)
  const [brouillon, setBrouillon] = useState<{ id?: string; comment: string; shared: boolean } | null>(null)
  /** The experience a click on this page recorded: taking its rating back removes it. */
  const [createdId, setCreatedId] = useState<string | null>(null)

  const opener = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  useEffect(() => {
    if (!brouillon && wasOpen.current) opener.current?.focus()
    wasOpen.current = !!brouillon
  }, [brouillon])

  const key = queryKeys.experiences(entityId)
  const save = useMutation({
    // The target travels with the change: once a rating is gone, `mine` can be another experience.
    mutationFn: async ({ id, remove, ...avis }: Avis & { id?: string; remove?: boolean }) => {
      if (id && remove) return deleteExperience(id).then(() => null)
      if (id) return updateExperience(id, avis)
      const created = await recordExperience({
        entityId,
        experienceType: doneFirst(types)[0],
        occurredAt: today(),
        rating: avis.rating ?? undefined,
        comment: avis.comment ?? undefined,
        shared: avis.shared,
      })
      setCreatedId(created.id)
      return created
    },
    onSuccess: (saved, { id }) => {
      // Written at once: a second click before the reload would otherwise record a second experience.
      queryClient.setQueryData<ExperienceResponse[]>(key, (before = []) =>
        !id && saved ? [...before, saved] : before.flatMap((e) => (e.id !== id ? [e] : saved ? [saved] : [])),
      )
      invaliderApresExperience(queryClient)
    },
  })

  const rating = save.isPending ? save.variables.rating : (mine?.rating ?? null)
  const comment = mine?.comment ?? null
  const shared = mine?.shared ?? false

  function noter(note: number) {
    if (save.isPending) return
    const id = mine?.id
    if (note !== rating) return save.mutate({ id, rating: note, comment, shared })
    const giveBack = () => {
      const now = queryClient.getQueryData<ExperienceResponse[]>(key)?.find((e) => e.id === id)
      return save.mutateAsync({ id: now?.id, rating: note, comment: now?.comment ?? null, shared: now?.shared ?? false })
    }
    save.mutate(
      { id, rating: null, comment, shared, remove: id === createdId && !comment },
      { onSuccess: () => toast('Note retirée', { label: 'Annuler', onAction: giveBack }) },
    )
  }

  function enregistrer({ id = mine?.id, ...ecrit }: NonNullable<typeof brouillon>) {
    if (save.isPending) return
    const texte = ecrit.comment.trim()
    const note = experiences.find((e) => e.id === id)?.rating ?? null
    save.mutate({ id, rating: note, comment: texte || null, shared: ecrit.shared && texte !== '' }, { onSuccess: () => setBrouillon(null) })
  }

  return (
    <section aria-label="Mon avis" className="flex max-w-[560px] flex-col gap-2">
      <div>
        <h2 className="mb-1 font-display text-bloc font-bold tracking-[-0.035em] text-textPrimary">
          Ma note{' '}
          {!rating && <span className="text-corps font-normal tracking-normal text-textDim">sur 10{rating === 0 && ' : 0'}</span>}
        </h2>
        {/* The margins put the first and the last dot on the edges of the text. */}
        <div role="group" aria-label="Ma note sur 10" className="mx-[calc(-5.55%+7px)] flex">
          {NOTES.map((note) => {
            const choisie = note === rating
            const remplie = rating !== null && note <= rating
            return (
              <button
                key={note}
                type="button"
                aria-pressed={choisie}
                aria-label={String(note)}
                onClick={() => noter(note)}
                className="group relative flex h-16 min-w-0 flex-1 flex-col items-center"
              >
                {note > 1 && (
                  <span aria-hidden="true" className={`absolute top-[19px] right-1/2 h-0.5 w-full ${remplie ? 'bg-textPrimary' : 'bg-textDim/40'}`} />
                )}
                <span aria-hidden="true" className="relative z-[1] flex h-10 items-center">
                  {choisie ? (
                    <span className="flex size-10 items-center justify-center rounded-full bg-textPrimary font-display text-section font-bold text-background tabular-nums">
                      {note}
                    </span>
                  ) : (
                    <span
                      className={`size-3 rounded-full border-2 transition-transform group-hover:scale-150 group-focus-visible:scale-150 motion-reduce:transition-none ${
                        remplie ? 'border-textPrimary bg-textPrimary' : 'border-textDim bg-background'
                      }`}
                    />
                  )}
                </span>
                {!choisie && (
                  <span aria-hidden="true" className="font-display text-secondaire font-semibold text-textDim tabular-nums group-hover:text-textPrimary">
                    {note}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {brouillon ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            enregistrer(brouillon)
          }}
        >
          <textarea
            autoFocus
            aria-label="Mon avis"
            rows={3}
            value={brouillon.comment}
            onChange={(event) => setBrouillon({ ...brouillon, comment: event.target.value })}
            className="champ"
          />
          <ShareWithFriends
            comment={brouillon.comment}
            rated={rating !== null}
            shared={brouillon.shared}
            onChange={(ouvert) => setBrouillon({ ...brouillon, shared: ouvert })}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={save.isPending || (!comment && !brouillon.comment.trim())} className="btn-primaire">
              {save.isPending ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={() => setBrouillon(null)} className="btn-secondaire">
              Annuler
            </button>
          </div>
        </form>
      ) : comment ? (
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 py-2 text-lg break-words whitespace-pre-line text-textPrimary">
            {comment}
            {shared && <Users size={16} role="img" aria-label="Visible par mes amis" className="ml-2 inline align-baseline text-textDim" />}
          </p>
          <button
            ref={opener}
            type="button"
            aria-label="Modifier mon avis"
            onClick={() => setBrouillon({ id: mine?.id, comment, shared })}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-textDim hover:text-textPrimary"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          ref={opener}
          type="button"
          onClick={() => setBrouillon({ id: mine?.id, comment: '', shared: false })}
          className="min-h-11 w-fit text-left text-lg text-textDim hover:text-textPrimary"
        >
          Écrire un avis…
        </button>
      )}
      {save.isError && <ErrorBanner message={save.error.message} />}
    </section>
  )
}
