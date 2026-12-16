import { useState } from 'react'
import { Plus } from 'lucide-react'
import { ExperienceForm } from './ExperienceForm'
import { ExperienceRow } from './ExperienceRow'
import type { ExperienceResponse, VariantDto } from '@/common/types/api'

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
  const [formOpen, setFormOpen] = useState(false)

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

      <ExperienceForm
        entityId={entityId}
        allowedExperienceTypes={allowedExperienceTypes}
        variants={variants}
        open={formOpen}
        onSaved={() => setFormOpen(false)}
      />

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
