import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ListOrdered, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { deleteExperience, listExperiences, recordExperience, updateExperience } from '@/common/api/experiences'
import { BarreChoix } from '@/common/components/classement/BarreChoix'
import { TuileClassement } from '@/common/components/classement/TuileClassement'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { Squelette } from '@/common/components/Squelette'
import { useQuickRank } from '@/common/hooks/useQuickRank'
import { doneFirst, myReviewOf } from '@/common/lib/experiences'
import { invaliderApresExperience } from '@/common/lib/invalidations'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { useToast } from '@/common/lib/toast'
import type { ExperienceResponse } from '@/common/types/api'
import { useClassement, type OeuvreNotee } from './useClassement'

const NOTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** The better the rating, the larger the covers. */
const hauteur = (note: number | null) =>
  note === null || note < 5 ? 'h-[84px] lg:h-[104px]' : note < 7 ? 'h-[100px] lg:h-[132px]' : note < 9 ? 'h-[122px] lg:h-[168px]' : 'h-[150px] lg:h-[216px]'

/**
 * The Classement view of Collection: my ratings out of 10 make the ranking of a
 * category. Choose a cover, then a rating in the bar at the bottom.
 */
export function ClassementCollection() {
  const { choisi, chargement, pret, erreur } = useClassement()
  return (
    <div className="flex flex-col gap-4">
      {erreur && <ErrorBanner message={erreur} />}
      {chargement && <Squelette lignes={3} />}
      {pret && !choisi && <EtatVide icone={ListOrdered} titre="Rien à noter pour l'instant" />}
      {/* One board per category: the cover chosen in one means nothing in the next. */}
      {choisi && <Tableau key={choisi.entityType.id} {...choisi} />}
    </div>
  )
}

function Tableau({ entityType, parNote, aNoter }: NonNullable<ReturnType<typeof useClassement>['choisi']>) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [active, setActive] = useState<string | null>(null)
  const file = useQuickRank<OeuvreNotee>()

  /** Written at once in the list the board reads, then read again. */
  const ranger = (entityId: string, id: string, saved: ExperienceResponse | null) => {
    queryClient.setQueryData<ExperienceResponse[]>(queryKeys.allExperiences, (avant) =>
      avant && [...avant.filter((e) => e.id !== id), ...(saved ? [saved] : [])],
    )
    // Its page must not open on the list from before: a click there would record a second experience.
    queryClient.removeQueries({ queryKey: queryKeys.experiences(entityId) })
    invaliderApresExperience(queryClient)
  }

  /** Gives back what one rating changed, and nothing else: a review written since stays. */
  const annuler = async (entityId: string, id: string, note: number, avant: number | null, creee: boolean) => {
    const now = (await listExperiences(entityId)).find((e) => e.id === id)
    if (now?.rating !== note) throw new Error('la note a changé entre-temps')
    if (creee && !now.comment) return ranger(entityId, id, await deleteExperience(id).then(() => null))
    ranger(entityId, id, await updateExperience(id, { rating: avant, comment: now.comment, shared: now.shared }))
  }

  const noter = useMutation({
    // One at a time: the second must read what the first one wrote.
    scope: { id: 'noter' },
    mutationFn: async ({ entityId, note }: { entityId: string; note: number }) => {
      // Read again: the change replaces the review too, and it may have been written elsewhere since.
      const mine = myReviewOf(await listExperiences(entityId))
      const saved = mine
        ? await updateExperience(mine.id, { rating: note, comment: mine.comment, shared: mine.shared })
        : await recordExperience({
            entityId,
            experienceType: doneFirst(entityType.allowedExperienceTypes)[0],
            occurredAt: isoLocal(new Date()),
            rating: note,
          })
      return { saved, avant: mine?.rating ?? null, creee: !mine }
    },
    onSuccess: ({ saved, avant, creee }, { entityId, note }) => {
      ranger(entityId, saved.id, saved)
      toast(`Noté ${note}`, { label: 'Annuler', onAction: () => annuler(entityId, saved.id, note, avant, creee) })
      // In a row, the bar stays open on the next work of the queue.
      if (file.isActive) file.ranked(entityId)
      else setActive(null)
    },
  })

  // Read from the board: a rating given back must not stay marked in the bar.
  const choisieId = file.isActive ? file.current?.entityId : active
  const choisie = [...parNote.flatMap(([, oeuvres]) => oeuvres), ...aNoter].find((o) => o.entityId === choisieId)
  const choisir = (note: number) => {
    if (!choisie || noter.isPending) return
    if (note === choisie.note) return setActive(null)
    noter.mutate({ entityId: choisie.entityId, note })
  }

  const rangees: [number | null, OeuvreNotee[]][] = [...parNote, ...(aNoter.length > 0 ? [[null, aNoter] as [null, OeuvreNotee[]]] : [])]

  return (
    <>
      {/* The last rows scroll clear of the bar. */}
      <ol className={`flex flex-col ${choisie ? 'pb-40 lg:pb-20' : ''}`}>
        {rangees.map(([note, oeuvres]) => (
          <li
            key={note ?? 'a-noter'}
            aria-label={note === null ? 'À noter' : `Noté ${note}`}
            className={
              note === null
                ? 'flex flex-col gap-3 pt-6'
                : 'grid grid-cols-[44px_minmax(0,1fr)] gap-x-3 border-b border-ligneVerre py-4 lg:grid-cols-[96px_minmax(0,1fr)] lg:py-5'
            }
          >
            {note === null ? (
              <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className="font-display text-section font-semibold text-textPrimary">À noter</h2>
                {aNoter.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      noter.reset()
                      file.start(aNoter)
                    }}
                    className="btn-secondaire"
                  >
                    <Zap size={15} />
                    Noter à la suite
                  </button>
                )}
              </div>
            ) : (
              <span aria-hidden="true" className="font-display text-4xl leading-none font-bold text-textPrimary tabular-nums lg:text-7xl">
                {note}
              </span>
            )}
            <div className="flex min-w-0 flex-wrap items-end gap-2 lg:gap-3">
              {oeuvres.map((oeuvre) => (
                <TuileClassement
                  key={oeuvre.entityId}
                  titre={oeuvre.title}
                  jaquette={oeuvre.coverImageUrl}
                  choisie={oeuvre.entityId === choisie?.entityId}
                  aria-label={`${oeuvre.title}, ${note === null ? 'à noter' : `noté ${note}`}`}
                  onClick={() => {
                    // The bar stays until the save has answered: a failure is said there.
                    if (noter.isPending) return
                    noter.reset()
                    file.stop()
                    setActive(oeuvre.entityId)
                  }}
                  className={hauteur(note)}
                />
              ))}
            </div>
          </li>
        ))}
      </ol>

      {choisie && (
        <BarreChoix
          libelle={`Note de ${choisie.title}`}
          titre={
            <Link to={`/entity/${choisie.entityId}`} className="hover:underline">
              {choisie.title}
            </Link>
          }
          progress={file.progress}
          error={noter.error?.message}
          enCours={noter.isPending}
          onTouche={(touche) => {
            // The keys of the row, in its order: 0 comes after 9.
            if (/^[0-9]$/.test(touche)) choisir(Number(touche) || 10)
          }}
          onSkip={
            file.isActive
              ? () => {
                  noter.reset()
                  file.next()
                }
              : undefined
          }
          onClose={() => {
            if (noter.isPending) return
            noter.reset()
            file.stop()
            setActive(null)
          }}
        >
          <div role="group" aria-label="Ma note sur 10" className="order-last flex w-[calc(100vw-40px)] lg:order-none lg:w-auto">
            {NOTES.map((note) => (
              <button
                key={note}
                type="button"
                aria-pressed={note === choisie.note}
                disabled={noter.isPending}
                onClick={() => choisir(note)}
                className={`flex h-11 min-w-0 flex-1 items-center justify-center rounded-full font-display text-corps font-semibold tabular-nums lg:w-11 lg:flex-none ${
                  note === choisie.note ? 'bg-textPrimary text-background' : 'text-textPrimary hover:bg-rowHover'
                }`}
              >
                {note}
              </button>
            ))}
          </div>
        </BarreChoix>
      )}
    </>
  )
}
