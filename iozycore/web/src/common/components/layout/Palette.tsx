import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Camera, ClipboardList, Library, ScanLine, Search } from 'lucide-react'
import { listWorks } from '@/common/api/works'
import { searchEntities } from '@/common/api/entities'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { listEntityTypes } from '@/common/api/entityTypes'
import { Jaquette } from '@/common/components/Jaquette'
import { useModalA11y } from '@/common/hooks/useModalA11y'
import { searchPocketCopy } from '@/common/lib/pocketCopy'
import { queryKeys } from '@/common/lib/queryKeys'
import type { WorkProgressDto } from '@/common/types/api'

interface Ligne {
  id: string
  titre: string
  sousTitre?: string
  visuel: ReactNode
  aller: string
}

interface Groupe {
  titre: string
  lignes: Ligne[]
}

/** A new value on each search, so the catalogue runs it again even for the same text. */
const maintenant = () => Date.now()

/** Works found "chez toi" shown at most, before the catalogue line. */
const CHEZ_TOI_MAX = 6
const REPRIS_MAX = 3
/** Works of the installation's catalogue shown at most. */
const CATALOGUE_MAX = 5

/**
 * N-13, the palette, first slice: opened over the screen one is on (Ctrl K,
 * or the field of the top bar). Empty, it offers the gestures and the works
 * moved last; typed, it finds what I have first ("Chez toi"), then what the
 * installation knows that I do not have, then hands the text to the search of
 * the providers. Arrows choose, Enter opens, Escape closes. The chosen line is
 * kept by its id: results arriving later never move the choice.
 */
export function Palette({ onFermer }: { onFermer: () => void }) {
  const navigate = useNavigate()
  const boite = useModalA11y<HTMLDivElement>(true, onFermer)
  const [texte, setTexte] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const recherche = useDebouncedValue(texte.trim(), 250)
  const idListe = useId()

  const oeuvres = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks })
  const types = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const catalogue = useQuery({
    queryKey: queryKeys.entities.search({ q: recherche }),
    queryFn: () => searchEntities({ q: recherche }),
    enabled: recherche.length > 0,
  })

  const groupes = useMemo<Groupe[]>(() => {
    const libelleType = new Map((types.data ?? []).map((t) => [t.id, t.label]))
    const ligneOeuvre = (o: WorkProgressDto): Ligne => ({
      id: `oeuvre-${o.entityId}`,
      titre: o.title,
      sousTitre: libelleType.get(o.entityTypeId),
      visuel: <Jaquette src={o.coverImageUrl} repli={null} className="h-11 w-8 rounded object-cover" />,
      aller: `/entity/${o.entityId}`,
    })
    const chezMoi = new Set((oeuvres.data ?? []).map((o) => o.entityId))
    const q = texte.trim()
    if (!q) {
      return [
        {
          titre: 'Gestes',
          lignes: [
            { id: 'scan', titre: 'Scanner un code-barres', visuel: <ScanLine size={20} />, aller: '/scan' },
            { id: 'photo', titre: 'Ajouter depuis une photo d’étagère', visuel: <Camera size={20} />, aller: '/import-photo' },
            { id: 'annonce', titre: 'Analyser une annonce', visuel: <ClipboardList size={20} />, aller: '/to-buy/analyse' },
            { id: 'catalogue', titre: 'Parcourir le catalogue', visuel: <Library size={20} />, aller: '/add' },
          ],
        },
        { titre: 'Repris récemment', lignes: (oeuvres.data ?? []).slice(0, REPRIS_MAX).map(ligneOeuvre) },
      ].filter((g) => g.lignes.length > 0)
    }
    return [
      { titre: 'Chez toi', lignes: searchPocketCopy(oeuvres.data ?? [], q).slice(0, CHEZ_TOI_MAX).map(ligneOeuvre) },
      {
        titre: 'Dans le catalogue de l’installation',
        // The rule of the catalogue page: a work with nothing catalogued is not offered.
        lignes: (recherche === q ? (catalogue.data ?? []) : [])
          .filter((e) => !chezMoi.has(e.id) && e.variants.length > 0)
          .slice(0, CATALOGUE_MAX)
          .map((e) => ({
            id: `catalogue-${e.id}`,
            titre: e.title,
            sousTitre: ['Pas chez toi', libelleType.get(e.entityTypeId)].filter(Boolean).join(' · '),
            visuel: <Jaquette src={coverImageUrlFrom(e.attributes)} repli={null} className="h-11 w-8 rounded object-cover" />,
            aller: `/entity/${e.id}`,
          })),
      },
      {
        titre: 'Ailleurs',
        lignes: [
          {
            id: 'chercher',
            titre: `Chercher « ${q} » hors du catalogue`,
            visuel: <Search size={20} />,
            aller: `/add?q=${encodeURIComponent(q)}`,
          },
        ],
      },
    ].filter((g) => g.lignes.length > 0)
  }, [texte, recherche, oeuvres.data, types.data, catalogue.data])

  const lignes = groupes.flatMap((g) => g.lignes)
  const indexActif = Math.max(0, lignes.findIndex((l) => l.id === activeId))
  const idOption = (ligne: Ligne) => `${idListe}-${ligne.id}`

  function ouvrir(ligne: Ligne | undefined) {
    if (!ligne) return
    onFermer()
    navigate(ligne.aller, ligne.id === 'chercher' ? { state: { recherche: maintenant() } } : undefined)
  }

  function surTouche(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const pas = event.key === 'ArrowDown' ? 1 : -1
      setActiveId(lignes[(indexActif + pas + lignes.length) % lignes.length]?.id ?? null)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      ouvrir(lignes[indexActif])
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onFermer}>
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-label="Chercher ou ajouter"
        onMouseDown={(event) => event.stopPropagation()}
        className="iozy-verre iozy-verre--fort entree-douce flex w-full max-w-[640px] flex-col overflow-hidden rounded-[26px]"
      >
        <div className="flex items-center gap-3 border-b border-textDim/20 px-5">
          <Search size={20} aria-hidden="true" className="shrink-0 text-textDim" />
          <input
            data-modal-initial-focus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={idListe}
            aria-activedescendant={lignes[indexActif] ? idOption(lignes[indexActif]) : undefined}
            aria-label="Chercher ou ajouter"
            placeholder="Un titre, un code-barres…"
            value={texte}
            onChange={(event) => {
              setTexte(event.target.value)
              setActiveId(null)
            }}
            onKeyDown={surTouche}
            className="h-16 min-w-0 flex-1 bg-transparent text-section text-textPrimary outline-none placeholder:text-textDim"
          />
          <kbd className="rounded-md border border-textDim/40 px-1.5 py-0.5 text-xs text-textDim">Échap</kbd>
        </div>
        <div id={idListe} role="listbox" aria-label="Résultats" className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto p-2">
          {groupes.map((groupe) => (
            <div key={groupe.titre} role="group" aria-label={groupe.titre} className="flex flex-col gap-0.5">
              <p aria-hidden="true" className="px-3 pt-2 pb-1 text-xs font-bold tracking-[0.12em] text-textDim uppercase">
                {groupe.titre}
              </p>
              {groupe.lignes.map((ligne) => {
                const choisie = lignes[indexActif]?.id === ligne.id
                return (
                  <div
                    key={ligne.id}
                    id={idOption(ligne)}
                    role="option"
                    aria-selected={choisie}
                    onMouseEnter={() => setActiveId(ligne.id)}
                    onClick={() => ouvrir(ligne)}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 ${choisie ? 'bg-textPrimary/10' : ''}`}
                  >
                    <span aria-hidden="true" className="flex w-8 shrink-0 justify-center text-vive">
                      {ligne.visuel}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-semibold text-textPrimary">{ligne.titre}</span>
                      {ligne.sousTitre && <span className="truncate text-sm text-textDim">{ligne.sousTitre}</span>}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        {oeuvres.data && (
          <p className="border-t border-textDim/20 px-5 py-2.5 text-right text-xs text-textDim">
            {oeuvres.data.length} {oeuvres.data.length > 1 ? 'œuvres' : 'œuvre'} chez toi
          </p>
        )}
      </div>
    </div>
  )
}
