import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { recordExperience } from '@/common/api/experiences'
import { queryKeys } from '@/common/lib/queryKeys'
import { Chip } from '@/common/components/Chip'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { ExperienceRow } from './ExperienceRow'
import { ShareWithFriends } from './ShareWithFriends'
import { variantLabel } from '@/common/lib/attributsTome'
import type { ExperienceResponse, VariantDto } from '@/common/types/api'
import { libelleExperienceType } from '@/common/lib/experiences'

interface ExperiencesSectionProps {
  entityId: string
  experiences: ExperienceResponse[]
  allowedExperienceTypes: string[]
  // Optional (absent for a type without the notion of volume) - lets the user say
  // WHICH volume an experience is about (audit "volume and series are mixed up":
  // until now an Experience only referenced the whole series, impossible
  // to tell "I read volume 3" from "I read volume 4" in the history).
  variants?: VariantDto[]
}

export function ExperiencesSection({ entityId, experiences, allowedExperienceTypes, variants = [] }: ExperiencesSectionProps) {
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [experienceType, setExperienceType] = useState(allowedExperienceTypes[0] ?? '')
  const [variantId, setVariantId] = useState('')
  const [rating, setRating] = useState(7)
  // Off until asked for: a slider left alone is not a rating of 7.
  const [rated, setRated] = useState(false)
  const [comment, setComment] = useState('')
  const [shared, setShared] = useState(false)

  const addMutation = useMutation({
    mutationFn: recordExperience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.experiences(entityId) })
      setFormOpen(false)
      setComment('')
      setShared(false)
      setRating(7)
      setRated(false)
      setVariantId('')
    },
  })

  const variantsById = new Map(variants.map((v) => [v.id, v]))
  const sorted = [...experiences].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-corps font-semibold text-textPrimary">Expériences</h3>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          aria-expanded={formOpen}
          className="flex min-h-11 items-center gap-1.5 text-secondaire font-medium text-accentText"
        >
          <Plus size={14} />
          Ajouter une expérience
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            addMutation.mutate({
              entityId,
              variantId: variantId || undefined,
              experienceType,
              // YYYY-MM-DD format expected by the backend, in explicit UTC
              // (same choice as on the iOS side, not the local time zone).
              occurredAt: new Date().toISOString().slice(0, 10),
              rating: rated ? rating : undefined,
              comment: comment.trim() || undefined,
              shared: shared && comment.trim() !== '',
            })
          }}
          className="flex flex-col gap-3 rounded-[15px] bg-background p-4"
        >
          <div className="flex gap-2">
            {allowedExperienceTypes.map((type) => (
              <Chip
                key={type}
                label={libelleExperienceType(type)}
                isActive={experienceType === type}
                onClick={() => setExperienceType(type)}
              />
            ))}
          </div>

          {variants.length > 0 && (
            <label className="flex flex-col gap-1 text-sm text-textDim">
              Tome concerné (optionnel)
              <select
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="champ"
              >
                <option value="">Toute la série</option>
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {variantLabel(v)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex min-h-11 items-center gap-2 text-sm text-textDim">
            <input type="checkbox" checked={rated} onChange={(e) => setRated(e.target.checked)} className="accent-accent" />
            Donner une note
          </label>
          {rated && (
            <label className="flex flex-col gap-1 text-sm text-textDim">
              Note : {rating}/10
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="accent-accent"
              />
            </label>
          )}

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Commentaire (optionnel)"
            rows={2}
            className="champ"
          />
          <ShareWithFriends comment={comment} rated={rated} shared={shared} onChange={setShared} />

          <button
            type="submit"
            disabled={addMutation.isPending}
            className="btn-primaire self-start"
          >
            {addMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
          </button>
          {addMutation.isError && <ErrorBanner message={addMutation.error.message} />}
        </form>
      )}

      {sorted.length === 0 && !formOpen && (
        <p className="text-secondaire text-faint">
          Aucune expérience enregistrée.
        </p>
      )}

      <ul className="flex flex-col gap-2.5">
        {sorted.map((experience) => (
          <ExperienceRow
            key={experience.id}
            experience={experience}
            entityId={entityId}
            variant={experience.variantId ? variantsById.get(experience.variantId) : undefined}
            parTome={variants.length > 0}
          />
        ))}
      </ul>
    </section>
  )
}
