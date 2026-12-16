import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { recordExperience } from '@/common/api/experiences'
import { Chip } from '@/common/components/Chip'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { variantLabel } from '@/common/lib/attributsTome'
import { doneFirst, libelleExperienceType } from '@/common/lib/experiences'
import { queryKeys } from '@/common/lib/queryKeys'
import type { VariantDto } from '@/common/types/api'
import { RatingPicker } from './RatingPicker'
import { ShareWithFriends } from './ShareWithFriends'

/**
 * Rates or comments a work: from "Noter" on the page, and from the list of
 * experiences. Closed, it keeps what was typed; a new work needs a new `key`.
 */
export function ExperienceForm({
  entityId,
  allowedExperienceTypes,
  variants = [],
  open,
  onSaved,
}: {
  entityId: string
  allowedExperienceTypes: string[]
  /** Says which volume it is about; none for a type without volumes. */
  variants?: VariantDto[]
  open: boolean
  onSaved: () => void
}) {
  const queryClient = useQueryClient()
  const types = doneFirst(allowedExperienceTypes)
  const [experienceType, setExperienceType] = useState(types[0] ?? '')
  const [variantId, setVariantId] = useState('')
  const [rating, setRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [shared, setShared] = useState(false)

  const addMutation = useMutation({
    mutationFn: recordExperience,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.experiences(entityId) })
      // The averages and the yearly review are counted on the experiences.
      queryClient.invalidateQueries({ queryKey: ['insights'] })
      setVariantId('')
      setRating(null)
      setComment('')
      setShared(false)
      onSaved()
    },
  })
  if (!open) return null

  return (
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
          rating: rating ?? undefined,
          comment: comment.trim() || undefined,
          shared: shared && comment.trim() !== '',
        })
      }}
      className="flex max-w-2xl flex-col gap-3 rounded-[15px] bg-background p-4"
    >
      <div className="flex flex-wrap gap-2">
        {types.map((type) => (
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

      <RatingPicker value={rating} onChange={setRating} />

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Commentaire (optionnel)"
        rows={2}
        className="champ"
      />
      <ShareWithFriends comment={comment} rated={rating !== null} shared={shared} onChange={setShared} />

      <button
        type="submit"
        disabled={addMutation.isPending}
        className="btn-primaire self-start"
      >
        {addMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
      </button>
      {addMutation.isError && <ErrorBanner message={addMutation.error.message} />}
    </form>
  )
}
