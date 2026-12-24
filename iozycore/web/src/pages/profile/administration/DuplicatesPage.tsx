import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CopyCheck, Merge, X } from 'lucide-react'
import { listDuplicates, mergeWorks, weighWork, type WeighedWork } from '@/common/api/duplicates'
import { CLASSE_CARTE } from '@/common/components/Carte'
import { EnTeteSection } from '@/common/components/EnTeteSection'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { EtatVide } from '@/common/components/EtatVide'
import { LienRetour } from '@/common/components/LienRetour'
import { ReserveeAdministrateur } from '@/common/components/ReserveeAdministrateur'
import { Squelette } from '@/common/components/Squelette'
import { useAuth } from '@/common/hooks/useAuth'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { queryKeys } from '@/common/lib/queryKeys'
import { WorkCover, WorkPicker } from '@/common/components/WorkPicker'

/**
 * Two pages of one work become one. The server suggests the pairs that look
 * alike; any other pair is picked by hand. One pair at a time, never on its
 * own: there is no way back.
 */
export function DuplicatesPage() {
  const { compte } = useAuth()
  if (compte?.admin !== true) return <ReserveeAdministrateur titre="Œuvres en double" />
  return <Duplicates />
}

function Duplicates() {
  const pairs = useQuery({ queryKey: queryKeys.admin.duplicates, queryFn: listDuplicates })

  return (
    <div className="flex flex-col gap-5">
      <LienRetour parDefaut={{ to: '/administration', libelle: 'Administration' }} />
      <EnTeteSection niveau={1} titre="Œuvres en double" />

      {pairs.isError && <ErrorBanner message={pairs.error.message} />}
      {pairs.isLoading && <Squelette lignes={3} />}
      {pairs.data?.length === 0 && <EtatVide icone={CopyCheck} titre="Aucun doublon repéré" />}
      {pairs.data?.map(({ kept, absorbed }) => (
        <PairToMerge key={`${kept.id} ${absorbed.id}`} works={[kept, absorbed]} />
      ))}

      <ChosenPair />
    </div>
  )
}

/** Two works picked by hand: a double whose titles have nothing in common. */
function ChosenPair() {
  const [chosen, setChosen] = useState<WeighedWork[]>([])
  const pick = useMutation({
    mutationFn: weighWork,
    onSuccess: (work) => setChosen((before) => [...before, work]),
  })

  return (
    <section aria-labelledby="autre-paire" className="flex flex-col gap-3">
      <h2 id="autre-paire" className="font-display text-section font-bold tracking-[-0.02em] text-textPrimary">
        Une autre paire
      </h2>
      {chosen.length === 2 ? (
        <PairToMerge works={[chosen[0], chosen[1]]} onLeave={() => setChosen([])} />
      ) : (
        <>
          {chosen.map((work) => (
            <div key={work.id} className={`${CLASSE_CARTE} flex items-center gap-3`}>
              <WorkCover work={work} className="w-12" />
              <span className="min-w-0 flex-1 font-medium text-textPrimary">{work.title}</span>
              <button
                type="button"
                onClick={() => setChosen([])}
                aria-label={`Retirer ${work.title}`}
                className="flex h-11 w-11 items-center justify-center rounded-full text-textDim hover:bg-rowHover hover:text-textPrimary"
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <WorkPicker
            key={chosen.length}
            label={chosen.length === 0 ? 'Première œuvre' : 'Deuxième œuvre'}
            entityTypeId={chosen[0]?.entityTypeId}
            without={chosen[0]?.id}
            disabled={pick.isPending}
            onPick={(work) => pick.mutate(work.id)}
          />
          {pick.isError && <ErrorBanner message={pick.error.message} />}
        </>
      )}
    </section>
  )
}

/** The two pages face to face. The chosen one stays, the other one goes into it. */
function PairToMerge({ works, onLeave }: { works: [WeighedWork, WeighedWork]; onLeave?: () => void }) {
  const queryClient = useQueryClient()
  const [keptId, setKeptId] = useState(works[0].id)
  const [asked, setAsked] = useState(false)
  const kept = works.find((work) => work.id === keptId) ?? works[0]
  const absorbed = works.find((work) => work !== kept) ?? works[1]

  const merge = useMutation({
    mutationFn: () => mergeWorks(kept.id, absorbed.id),
    // A merge touches the collection, the wishes, the ranks, the wall...: everything is read again.
    onSuccess: () => {
      onLeave?.()
      return queryClient.invalidateQueries()
    },
  })

  return (
    <div className={`${CLASSE_CARTE} flex flex-col gap-4`}>
      <fieldset disabled={merge.isPending}>
        <legend className="sr-only">Fiche à garder</legend>
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {works.map((work) => {
            const stays = work === kept
            return (
              <label
                key={work.id}
                className={`flex cursor-pointer flex-col gap-3 rounded-2xl p-3 ring-1 transition focus-within:ring-2 focus-within:ring-accent sm:flex-row ${
                  stays ? 'bg-accentTint ring-accent' : 'ring-line hover:ring-textDim'
                }`}
              >
                <input
                  type="radio"
                  name={`garder-${works[0].id}-${works[1].id}`}
                  checked={stays}
                  onChange={() => {
                    setKeptId(work.id)
                    setAsked(false)
                  }}
                  aria-label={['Garder ' + work.title, identityOf(work), weightOf(work)].filter(Boolean).join(', ')}
                  className="sr-only"
                />
                <WorkCover work={work} className={`w-24 shrink-0 sm:w-28 ${stays ? '' : 'opacity-60'}`} />
                <span className="flex min-w-0 flex-col items-start gap-1">
                  <span className="font-medium text-textPrimary">{work.title}</span>
                  {identityOf(work) && <span className="text-sm text-textDim">{identityOf(work)}</span>}
                  <span className="text-xs text-textDim">{weightOf(work)}</span>
                  {stays && (
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accentText">
                      <Check size={14} />
                      Gardée
                    </span>
                  )}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {asked ? (
        <div className="flex flex-col gap-2.5">
          <p className="text-sm text-dangerText">
            Fusionner « {absorbed.title} » ({weightOf(absorbed)}) dans « {kept.title} » ({weightOf(kept)}) ? Tomes, exemplaires, notes et envies de tous les comptes
            passent sur la fiche gardée, l’autre disparaît. Cette action est irréversible.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => merge.mutate()}
              disabled={merge.isPending}
              className="rounded-xl bg-danger px-3.5 py-2.5 text-secondaire font-semibold text-dangerInk disabled:opacity-50"
            >
              {merge.isPending ? 'Fusion...' : 'Confirmer la fusion'}
            </button>
            <button
              type="button"
              onClick={() => setAsked(false)}
              disabled={merge.isPending}
              className="rounded-xl px-3.5 py-2.5 text-secondaire text-textDim"
            >
              Annuler
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <button type="button" onClick={() => setAsked(true)} className="btn-secondaire">
            <Merge size={16} />
            Fusionner
          </button>
          {onLeave && (
            <button type="button" onClick={onLeave} className="btn-discret">
              Annuler
            </button>
          )}
        </div>
      )}
      {merge.isError && <ErrorBanner message={merge.error.message} />}
    </div>
  )
}

/** Who made it and when: what tells two works of the same title apart. */
function identityOf(work: WeighedWork): string {
  const year = work.attributes.startYear ?? work.attributes.yearPublished
  return [creatorFrom(work.attributes), year].filter(Boolean).join(' · ')
}

function weightOf(work: WeighedWork): string {
  const parts = (
    [
      [work.volumes, 'tome', 'tomes'],
      [work.ownerships, 'exemplaire', 'exemplaires'],
      [work.experiences, 'note', 'notes'],
      [work.wishes, 'envie', 'envies'],
    ] as const
  )
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count > 1 ? many : one}`)
  return parts.length > 0 ? parts.join(' · ') : 'Aucun exemplaire ni note'
}
