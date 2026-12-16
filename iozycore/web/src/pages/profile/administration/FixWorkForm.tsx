import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { mergeEntityAttributes, removeEntityAttribute, renameEntity } from '@/common/api/entities'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { RELEASE_DATE_ATTRIBUTE_KEY } from '@/common/lib/releaseDate'

/** The three things that make a work wrong for everyone: its title, its date, its image. Only what changed is written. */
export function FixWorkForm({
  work,
  label = 'Enregistrer',
  after,
  onClose,
}: {
  work: { id: string; title: string; attributes: Record<string, unknown> }
  label?: string
  /** What else the save means, once the corrections are written. */
  after?: () => Promise<void>
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const before: Record<string, string> = {
    [RELEASE_DATE_ATTRIBUTE_KEY]: String(work.attributes[RELEASE_DATE_ATTRIBUTE_KEY] ?? ''),
    [COVER_IMAGE_ATTRIBUTE_KEY]: String(work.attributes[COVER_IMAGE_ATTRIBUTE_KEY] ?? ''),
  }
  const [title, setTitle] = useState(work.title)
  const [typed, setTyped] = useState(before)

  const save = useMutation({
    mutationFn: async () => {
      if (title.trim() !== work.title) await renameEntity(work.id, title.trim())
      const changed = Object.entries(typed)
        .map(([key, value]) => [key, value.trim()] as const)
        .filter(([key, value]) => value !== before[key])
      const written = changed.filter(([, value]) => value !== '')
      if (written.length > 0) await mergeEntityAttributes(work.id, Object.fromEntries(written))
      for (const [key] of changed.filter(([, value]) => value === '')) await removeEntityAttribute(work.id, key)
      await after?.()
    },
    // The title and the cover stand on every list: everything is read again.
    onSuccess: () => {
      onClose()
      return queryClient.invalidateQueries()
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
      className="flex w-full flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5 text-sm text-textDim">
        Titre
        <input required pattern=".*\S.*" value={title} onChange={(e) => setTitle(e.target.value)} className="champ" autoComplete="off" />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-col gap-1.5 text-sm text-textDim">
          Date de sortie
          <input
            type="date"
            value={typed[RELEASE_DATE_ATTRIBUTE_KEY]}
            onChange={(e) => setTyped({ ...typed, [RELEASE_DATE_ATTRIBUTE_KEY]: e.target.value })}
            className="champ"
          />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm text-textDim">
          Adresse de l’image
          <input
            type="url"
            pattern="https?://.+"
            value={typed[COVER_IMAGE_ATTRIBUTE_KEY]}
            onChange={(e) => setTyped({ ...typed, [COVER_IMAGE_ATTRIBUTE_KEY]: e.target.value })}
            placeholder="https://"
            autoComplete="off"
            className="champ"
          />
        </label>
      </div>
      {save.isError && <ErrorBanner message={save.error.message} />}
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className="btn-primaire">
          <Check size={16} />
          {label}
        </button>
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-4 text-sm text-textDim hover:text-textPrimary">
          Annuler
        </button>
      </div>
    </form>
  )
}
