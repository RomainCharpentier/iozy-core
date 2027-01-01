import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ListChecks, Upload } from 'lucide-react'
import { addChecklist } from '@/common/api/entities'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { parseChecklist } from './checklist'

/** Brings every element a work has, pasted or from a file: the total of what no source covers. */
export function ChecklistSection({ entityId }: { entityId: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const items = parseChecklist(text)
  const add = useMutation({
    mutationFn: () => addChecklist(entityId, items),
    onSuccess: () => {
      setText('')
      setOpen(false)
      return invaliderApresPossession(queryClient)
    },
  })

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-secondaire w-fit">
        <ListChecks size={15} aria-hidden="true" />
        Liste à cocher
      </button>
      {open && (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            aria-label="Les éléments, un par ligne"
            placeholder={'1 ; Marianne ; 2024\n2 ; Semeuse ; 1903'}
            className="champ"
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-secondaire w-fit cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
              <Upload size={15} aria-hidden="true" />
              Choisir un fichier
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                className="sr-only"
                onChange={(e) => {
                  void e.target.files?.[0]?.text().then(setText)
                  e.target.value = ''
                }}
              />
            </label>
            <button type="button" onClick={() => add.mutate()} disabled={items.length === 0 || add.isPending} className="btn-primaire w-fit">
              {items.length > 1 ? `Ajouter ${items.length} éléments` : 'Ajouter'}
            </button>
          </div>
          {add.isError && <ErrorBanner message={add.error.message} />}
        </>
      )}
    </div>
  )
}
