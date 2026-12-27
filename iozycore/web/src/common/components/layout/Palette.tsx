import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, Check, ClipboardList, Coins, Library, Plus, ScanLine, Search, ShoppingBag, X } from 'lucide-react'
import { fetchWork, listWorks } from '@/common/api/works'
import { acquireElement, listToBuy } from '@/common/api/purchases'
import { getCollectionValue } from '@/common/api/insights'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { invaliderApresPossession } from '@/common/lib/invalidations'
import { estBienCouvert, ligneCouverture, montantEstime, phraseCouverture } from '@/common/lib/couverture'
import { grouperLignes } from '@/common/lib/groupesAAcheter'
import { isoLocal } from '@/common/lib/releaseDate'
import { useToast } from '@/common/lib/toast'
import { searchEntities } from '@/common/api/entities'
import { useDebouncedValue } from '@/common/hooks/useDebouncedValue'
import { coverImageUrlFrom } from '@/common/lib/coverImage'
import { listEntityTypes } from '@/common/api/entityTypes'
import { Jaquette } from '@/common/components/Jaquette'
import { useModalA11y } from '@/common/hooks/useModalA11y'
import { searchPocketCopy } from '@/common/lib/pocketCopy'
import { queryKeys } from '@/common/lib/queryKeys'
import { gradientFor } from '@/common/theme/gradient'
import type { CollectionValueDto, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'

interface Ligne {
  id: string
  titre: string
  sousTitre?: string
  /** The subtitle is a sentence: it wraps instead of being cut. */
  phrase?: boolean
  visuel: ReactNode
  /** Where Enter leads; absent on a gesture. */
  aller?: string
  /** A gesture that writes: Enter, or Ctrl + Enter from any line, runs it. */
  agir?: () => void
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

/** The cover of a line, or the gradient of its title. */
function SmallCover({ src, title }: { src: string | null; title: string }) {
  return (
    <span className="block h-11 w-8 overflow-hidden rounded" style={{ background: gradientFor(title) }}>
      <Jaquette src={src} repli={null} className="h-full w-full object-cover" />
    </span>
  )
}

/** "frieren 14": a title, then the number of a volume. */
function lireTome(texte: string): { titre: string; numero: number } | null {
  const lu = /^(.+?)\s+(\d{1,3})$/.exec(texte.trim())
  return lu ? { titre: lu[1], numero: Number(lu[2]) } : null
}

/** "978-2-7234-8852-5": the digits of a barcode (EAN-8, UPC, EAN-13) or of an old ISBN, spaces and dashes aside. */
function readBarcode(text: string): string | null {
  const code = text.replace(/[\s-]/g, '').toUpperCase()
  return /^(\d{8}|\d{9}[\dX]|\d{12,13})$/.test(code) ? code : null
}

/** "valeur": the new price of the collection, with what it covers (A-28). An empty collection has none. */
function reponseValeur(v: CollectionValueDto): Ligne[] {
  const [avecPrix, total] = [v.pricedOwnershipCount, v.totalActiveOwnershipCount]
  if (total === 0) return []
  const couvert = estBienCouvert(avecPrix, total)
  return [
    {
      id: 'valeur',
      titre: couvert ? `${montantEstime(v.totalKnownValue, avecPrix, total)} en neuf` : 'Valeur de ta collection',
      sousTitre: couvert ? ligneCouverture(avecPrix, total) : phraseCouverture(v.totalKnownValue, avecPrix, total),
      phrase: true,
      visuel: <Coins size={20} />,
      aller: '/collection?chiffres=1',
    },
  ]
}

/** "manques": the next volume of each series one continues, never the whole gap (A-19). */
function reponseManques(liste: ToBuyLineDto[]): Ligne[] {
  const { sortis, suite } = grouperLignes(liste, isoLocal(new Date()))
  const n = new Set([...sortis, ...suite].filter((l) => l.elements[0]?.number != null).map((l) => l.entityId)).size
  const titre = n === 0 ? 'Aucun tome ne te manque' : n === 1 ? '1 prochain tome te manque' : `${n} prochains tomes te manquent`
  return [{ id: 'manques', titre, visuel: <ShoppingBag size={20} />, aller: '/to-buy' }]
}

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

  // "frieren 14": the work I have whose title is typed, and its volume 14.
  const tomeLu = lireTome(recherche)
  const candidat = tomeLu ? searchPocketCopy(oeuvres.data ?? [], tomeLu.titre)[0] : undefined
  const detail = useQuery({
    queryKey: queryKeys.works.detail(candidat?.entityId ?? ''),
    queryFn: () => fetchWork(candidat!.entityId),
    enabled: !!candidat,
  })

  const mot = texte.trim().toLowerCase()
  const demandeValeur = mot === 'valeur'
  const demandeManques = mot === 'manque' || mot === 'manques'
  const valeur = useQuery({ queryKey: queryKeys.insights.value, queryFn: getCollectionValue, enabled: demandeValeur })
  const manques = useQuery({ queryKey: queryKeys.purchases.toBuy, queryFn: listToBuy, enabled: demandeManques })

  // What could not be read, said in one line; the other sections still answer.
  const muets = [
    oeuvres.isLoadingError && 'ta collection',
    recherche !== '' && recherche === texte.trim() && catalogue.isLoadingError && 'le catalogue de l’installation',
    candidat && detail.isLoadingError && `les tomes de ${candidat.title}`,
    demandeValeur && valeur.isLoadingError && 'la valeur de ta collection',
    demandeManques && manques.isLoadingError && 'tes manques',
  ].filter(Boolean)

  const queryClient = useQueryClient()
  const toast = useToast()
  const ajout = useMutation({
    mutationFn: (cible: { entityId: string; cle: string; nom: string }) => acquireElement(cible.entityId, cible.cle),
    onSuccess: (acquis, cible) => toast(`${cible.nom} : dans ta collection`, annulationAcquisition([acquis], queryClient, toast)),
    onError: (error) => toast(`Impossible de l'ajouter : ${error.message}`),
    onSettled: () => invaliderApresPossession(queryClient),
  })

  const groupes = ((): Groupe[] => {
    const libelleType = new Map((types.data ?? []).map((t) => [t.id, t.label]))
    const ligneOeuvre = (o: WorkProgressDto): Ligne => ({
      id: `oeuvre-${o.entityId}`,
      titre: o.title,
      sousTitre: libelleType.get(o.entityTypeId),
      visuel: <SmallCover src={o.coverImageUrl} title={o.title} />,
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
    // A code is not a title: the search would offer to create a work named after it.
    const code = readBarcode(q)
    if (code) {
      return [
        {
          titre: 'Un geste',
          lignes: [{ id: 'code', titre: `Chercher le code-barres ${code}`, visuel: <ScanLine size={20} />, aller: `/scan?code=${code}` }],
        },
      ]
    }
    const tome = candidat && tomeLu && detail.data?.entityId === candidat.entityId
      ? detail.data.elements.find((e) => e.number === tomeLu.numero && !e.optional)
      : undefined
    const nomTome = tome && candidat ? `${candidat.title} tome ${tome.number}` : ''
    const geste: Groupe | null =
      !tome || !candidat
        ? null
        : tome.state === 'OWNED'
          ? {
              titre: 'Réponse',
              lignes: [{ id: `a-${tome.key}`, titre: `Tu as le tome ${tome.number} de ${candidat.title}`, visuel: <Check size={20} />, aller: `/entity/${candidat.entityId}` }],
            }
          : tome.state === 'MISSING' || tome.state === 'WANTED'
            ? {
                titre: 'Un geste',
                lignes: [
                  {
                    id: `ajouter-${tome.key}`,
                    titre: `Ajouter le tome ${tome.number} de ${candidat.title} à ta collection`,
                    visuel: <Plus size={20} />,
                    agir: () => ajout.mutate({ entityId: candidat.entityId, cle: tome.key, nom: nomTome }),
                  },
                ],
              }
            : null
    const chezToi = searchPocketCopy(oeuvres.data ?? [], q)
    return [
      ...(geste ? [geste] : []),
      { titre: 'Chez toi', lignes: (chezToi.length > 0 || !candidat ? chezToi : [candidat]).slice(0, CHEZ_TOI_MAX).map(ligneOeuvre) },
      {
        titre: 'Dans le catalogue de l’installation',
        // The rule of the catalogue page: a work with nothing catalogued is not offered.
        lignes: (recherche === q ? (catalogue.data ?? []) : [])
          .filter((e) => !chezMoi.has(e.id) && e.variants.length > 0)
          .slice(0, CATALOGUE_MAX)
          .map((e) => ({
            id: `catalogue-${e.id}`,
            titre: e.title,
            // My works not read: nothing says it is not mine.
            sousTitre: [oeuvres.data && 'Pas chez toi', libelleType.get(e.entityTypeId)].filter(Boolean).join(' · '),
            visuel: <SmallCover src={coverImageUrlFrom(e.attributes)} title={e.title} />,
            aller: `/entity/${e.id}`,
          })),
      },
      // After the titles: Enter keeps opening the first title that matches.
      {
        titre: 'Réponse',
        lignes: demandeValeur && valeur.data ? reponseValeur(valeur.data) : demandeManques && manques.data ? reponseManques(manques.data) : [],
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
  })()

  const lignes = groupes.flatMap((g) => g.lignes)
  const indexActif = Math.max(0, lignes.findIndex((l) => l.id === activeId))
  const idOption = (ligne: Ligne) => `${idListe}-${ligne.id}`

  function ouvrir(ligne: Ligne | undefined) {
    if (!ligne) return
    onFermer()
    if (ligne.agir) ligne.agir()
    else if (ligne.aller) navigate(ligne.aller, ligne.id === 'chercher' ? { state: { recherche: maintenant() } } : undefined)
  }

  function surTouche(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const pas = event.key === 'ArrowDown' ? 1 : -1
      setActiveId(lignes[(indexActif + pas + lignes.length) % lignes.length]?.id ?? null)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      // Ctrl + Enter runs the gesture whatever line is chosen.
      ouvrir(event.ctrlKey || event.metaKey ? lignes.find((l) => l.agir) : lignes[indexActif])
    }
  }

  return (
    // On a phone it takes the whole screen, the lines under the thumb and the field at the bottom.
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 backdrop-blur-sm lg:px-4 lg:pt-[12vh]" onMouseDown={onFermer}>
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-label="Chercher ou ajouter"
        onMouseDown={(event) => event.stopPropagation()}
        // Solid, not glass: over the dark veil, the glass turned grey in the light theme and the small text faded (3.6:1).
        className="entree-douce flex w-full border-ligneVerre bg-surface shadow-token-elevated lg:border flex-col overflow-hidden max-lg:h-full lg:max-w-[640px] lg:rounded-[26px]"
      >
        <div className="flex items-center gap-3 border-textDim/20 px-5 max-lg:order-last max-lg:border-t max-lg:pb-[env(safe-area-inset-bottom)] lg:border-b">
          <button type="button" onClick={onFermer} aria-label="Fermer" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center text-textDim lg:hidden">
            <X size={20} />
          </button>
          <Search size={20} aria-hidden="true" className="shrink-0 text-textDim max-lg:hidden" />
          <input
            data-modal-initial-focus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={idListe}
            aria-activedescendant={lignes[indexActif] ? idOption(lignes[indexActif]) : undefined}
            aria-label="Chercher ou ajouter"
            placeholder="Titre ou code-barres"
            value={texte}
            onChange={(event) => {
              setTexte(event.target.value)
              setActiveId(null)
            }}
            onKeyDown={surTouche}
            className="h-16 min-w-0 flex-1 bg-transparent text-corps lg:text-section text-textPrimary outline-none placeholder:text-textDim"
          />
          <kbd className="rounded-md border border-textDim/40 px-1.5 py-0.5 text-xs text-textDim max-lg:hidden">Échap</kbd>
          <button
            type="button"
            onClick={() => {
              onFermer()
              navigate('/scan')
            }}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-vive px-4 font-semibold text-encreVive lg:hidden"
          >
            <ScanLine size={18} aria-hidden="true" />
            Scanner
          </button>
        </div>
        <div id={idListe} role="listbox" aria-label="Résultats" className="flex flex-col gap-1 overflow-y-auto p-2 max-lg:flex-1 lg:max-h-[60vh] max-lg:[&>:first-child]:mt-auto">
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
                      {ligne.sousTitre && <span className={`text-sm text-textDim ${ligne.phrase ? '' : 'truncate'}`}>{ligne.sousTitre}</span>}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <p role="status" className="px-5 text-sm text-textDim">
          {muets.length > 0 && <span className="block py-2.5">Indisponible pour le moment : {muets.join(', ')}</span>}
        </p>
        {oeuvres.data && (
          <p className="border-t border-textDim/20 px-5 py-2.5 text-right text-xs text-textDim max-lg:hidden">
            {oeuvres.data.length} {oeuvres.data.length > 1 ? 'œuvres' : 'œuvre'} chez toi
          </p>
        )}
      </div>
    </div>
  )
}
