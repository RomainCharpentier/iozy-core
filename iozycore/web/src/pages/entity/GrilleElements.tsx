import { useEffect, useRef, useState } from 'react'
import { Check, Eye, Heart, Trash2 } from 'lucide-react'
import { ElementManquant } from '@/common/components/ElementManquant'
import { Jaquette } from '@/common/components/Jaquette'
import type { WorkElementDto } from '@/common/types/api'
import type { GesteJeLAi } from './elementsOeuvre'
import { ArcActions } from './ArcActions'
import { useFadeChangedTiles } from './useFadeChangedTiles'

/**
 * The elements of a work: the volumes of a series, the games of a licence, the
 * expansions of a box, or the work itself (lot 213).
 *
 * <h2>The shape says the state</h2>
 * What is owned shows its cover (its own, or the work's); what is missing is an
 * outline in the vivid tone that breathes (ElementManquant). No word of state
 * under any element: the accessible name says what it is and what a click does.
 *
 * <h2>Two gestures, and only two</h2>
 * A click on a missing element: "je l'ai", at once - adding destroys nothing.
 * A click on an owned element arms its removal in place ("Retirer Tome 3" and
 * "Garder" on the tile itself); only the second click removes. Escape, or
 * arming another tile, disarms it. Never a dialog.
 *
 * <h2>The shape of an element</h2>
 * The one the type declares (`forme`, an aspect class). A type that declares
 * none - a custom type as created - shows each element as its whole cover, in
 * its own proportions, never cropped.
 */
export function GrilleElements({
  elements,
  forme,
  jaquetteOeuvre,
  gesteDe,
  onJeLAi,
  onRetirer,
  peutRetirer = () => true,
  onVoir,
  onJeLeVeux,
  immobile,
  consultation,
  enCours,
}: {
  elements: WorkElementDto[]
  /** Aspect class of the type, or null: the whole cover. */
  forme: string | null
  jaquetteOeuvre: string | null
  /** What a click on an element not owned does; null = no gesture. */
  gesteDe: (element: WorkElementDto) => GesteJeLAi
  onJeLAi: (element: WorkElementDto) => void
  /** Absent: owned elements are not removable here (a visitor). */
  onRetirer?: (element: WorkElementDto) => void
  /** Whether a copy of this owned element lives here and can be removed (not one derived from another entity). */
  peutRetirer?: (element: WorkElementDto) => boolean
  /** Opens the page of a numbered element (a volume). Given, a click on a volume
   *  fans out the arc of its actions instead of acting at once (lot 274). */
  onVoir?: (element: WorkElementDto) => void
  /** Puts a missing volume into the wishes, or takes it out. */
  onJeLeVeux?: (element: WorkElementDto) => void
  /** Paused or dropped: what is missing does not breathe. */
  immobile: boolean
  /** A visitor: elements of the catalog, nobody's collection - no state at all. */
  consultation: boolean
  /** Keys of the elements whose gesture is running. */
  enCours: ReadonlySet<string>
}) {
  const [armee, setArmee] = useState<string | null>(null)
  const [toutVoir, setToutVoir] = useState(false)

  const liste = useRef<HTMLUListElement>(null)
  useFadeChangedTiles(liste, elements)
  useEffect(() => {
    if (!armee) return
    const surTouche = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setArmee(null)
    }
    // A click outside the unfolded tile folds it.
    const surClic = (event: PointerEvent) => {
      const ici = liste.current?.querySelector('[data-arc-ouvert]')
      if (ici && !ici.contains(event.target as Node)) setArmee(null)
    }
    window.addEventListener('keydown', surTouche)
    document.addEventListener('pointerdown', surClic)
    return () => {
      window.removeEventListener('keydown', surTouche)
      document.removeEventListener('pointerdown', surClic)
    }
  }, [armee])
  const plier = () => setArmee(null)
  /** Every action of the arc folds it first. */
  const agir = (action: () => void) => () => {
    plier()
    action()
  }

  const colonnes = colonnesPour(forme)

  // Optional elements not owned (the hundred expansions a box can have, the
  // games of a big licence) are a catalogue, not a to-do list: the first few
  // show, the rest wait behind one button. What is owned or counted always shows.
  const facultatifsAbsents = elements.filter((e) => e.optional && e.state !== 'OWNED')
  const facultatifsRepliables = facultatifsAbsents.length > PREMIERS_FACULTATIFS ? facultatifsAbsents.slice(PREMIERS_FACULTATIFS) : []
  // A-20: one volume of One Piece is not 109 empty slots. What is owned, the gaps before
  // it and the next few show; the rest of the series folds into one tile.
  const suiteRepliable = suiteARelier(elements)
  const repliables = [...suiteRepliable, ...facultatifsRepliables]
  const masques = toutVoir ? new Set<string>() : new Set(repliables.map((e) => e.key))
  const visibles = elements.filter((e) => !masques.has(e.key))

  return (
    <ul ref={liste} className={`grid gap-2.5 ${colonnes}`} aria-label="Éléments de l’œuvre">
      {visibles.map((element) => {
        const visible = element.number !== null ? String(element.number) : element.label
        const tuile = (
          <TuileJaquette forme={forme} jaquette={element.coverImageUrl} secours={jaquetteOeuvre} visible={visible} estompee={false} nom={element.number === null} />
        )

        if (consultation) {
          return (
            <li key={element.key} className="relative">
              <span className="sr-only">{element.label}</span>
              <div aria-hidden="true">
                {tuile}
              </div>
            </li>
          )
        }

        // A missing element shows its own cover when it is known, faint under the outline:
        // recognisable, never louder than what is owned. Faded, not grey: many manga covers
        // are already black and white (owner, 2026-12-10).
        const couvertureManquant =
          element.state !== 'OWNED' && element.coverImageUrl && forme !== null ? (
            <Jaquette src={element.coverImageUrl} repli={null} className="absolute inset-0 h-full w-full object-cover opacity-30" />
          ) : null
        const voile = couvertureManquant && element.number === null && <Voile className="from-background via-background/75" />
        const numeroManquant = <span className="relative">{visible}</span>
        const enArc = !!onVoir && element.number !== null
        const armeeIci = armee === element.key
        const basculer = () => setArmee(armeeIci ? null : element.key)

        if (element.state === 'OWNED' && enArc) {
          const retirable = !!onRetirer && peutRetirer(element)
          return (
            <li key={element.key} className="relative" data-element-cle={element.key} data-arc-ouvert={armeeIci || undefined}>
              <button
                type="button"
                aria-label={element.label}
                title={element.label}
                aria-expanded={armeeIci}
                onClick={basculer}
                className="block w-full text-left transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1 motion-reduce:transform-none"
              >
                {tuile}
              </button>
              {armeeIci && (
                <ArcActions
                  actions={[
                    { libelle: `Voir le tome ${element.number}`, icone: <Eye size={19} />, onClick: agir(() => onVoir(element)) },
                    ...(retirable
                      ? [
                          {
                            libelle: `Retirer ${element.label}`,
                            confirmer: `Confirmer le retrait du tome ${element.number}`,
                            icone: <Trash2 size={19} />,
                            desactive: enCours.has(element.key),
                            onClick: agir(() => onRetirer?.(element)),
                          },
                        ]
                      : []),
                  ]}
                />
              )}
            </li>
          )
        }

        if (element.state !== 'OWNED' && enArc) {
          const geste = gesteDe(element)
          const voulu = element.state === 'WANTED'
          return (
            <li key={element.key} className="relative" data-element-cle={element.key} data-arc-ouvert={armeeIci || undefined}>
              <ElementManquant
                libelle={element.label}
                onJeLAi={basculer}
                ouvert={armeeIci}
                immobile={immobile}
                className={`w-full ${forme ?? 'p-0'} ${enCours.has(element.key) ? 'cursor-wait' : ''}`}
              >
                {couvertureManquant}
                {numeroManquant}
              </ElementManquant>
              {armeeIci && (
                <ArcActions
                  actions={[
                    { libelle: `Voir le tome ${element.number}`, icone: <Eye size={19} />, onClick: agir(() => onVoir(element)) },
                    ...(geste
                      ? [
                          {
                            libelle: `J'ai le tome ${element.number}`,
                            icone: <Check size={20} strokeWidth={2.6} />,
                            desactive: enCours.has(element.key),
                            onClick: agir(() => onJeLAi(element)),
                          },
                        ]
                      : []),
                    ...(onJeLeVeux
                      ? [
                          {
                            libelle: voulu ? `Retirer le tome ${element.number} de mes envies` : `Je veux le tome ${element.number}`,
                            icone: <Heart size={19} className={voulu ? 'fill-current' : undefined} />,
                            actif: voulu,
                            onClick: agir(() => onJeLeVeux(element)),
                          },
                        ]
                      : []),
                  ]}
                />
              )}
            </li>
          )
        }

        if (element.state === 'OWNED') {
          const retirable = !!onRetirer && peutRetirer(element)
          return (
            <li key={element.key} className="relative" data-element-cle={element.key}>
              <button
                type="button"
                aria-label={element.label}
                title={element.label}
                aria-expanded={retirable ? armeeIci : undefined}
                disabled={!retirable}
                onClick={() => setArmee(armeeIci ? null : element.key)}
                className="block w-full text-left transition-transform duration-300 hover:-translate-y-1 focus-visible:-translate-y-1 motion-reduce:transform-none disabled:cursor-default disabled:hover:translate-y-0"
              >
                {tuile}
              </button>
              {armeeIci && retirable && (
                <div className="iozy-verre iozy-verre--fort absolute inset-x-1 bottom-1 flex flex-col gap-1 rounded-lg p-1.5">
                  <button
                    type="button"
                    autoFocus
                    disabled={enCours.has(element.key)}
                    onClick={() => {
                      setArmee(null)
                      onRetirer?.(element)
                    }}
                    className="min-h-11 rounded-md bg-danger px-2 text-xs font-semibold text-dangerInk disabled:opacity-60"
                  >
                    Retirer {element.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => setArmee(null)}
                    className="min-h-11 rounded-md px-2 text-xs font-semibold text-textPrimary"
                  >
                    Garder
                  </button>
                </div>
              )}
            </li>
          )
        }

        const geste = gesteDe(element)
        const contenu = (
          <>
            {forme === null && (
              // The shape of a custom element is its cover, drawn faintly
              // under the outline so the missing one keeps the same size.
              <span aria-hidden="true" className="block w-full opacity-[0.15]">
                <TuileJaquette forme={null} jaquette={jaquetteOeuvre} visible="" estompee />
              </span>
            )}
            {couvertureManquant}
            {voile}
            {forme === null ? <span className="absolute bottom-2 left-2">{visible}</span> : numeroManquant}
          </>
        )
        if (!geste) {
          return (
            <li key={element.key} className="relative" data-element-cle={element.key}>
              <span
                role="img"
                aria-label={element.label}
                className={`iozy-manque iozy-teinte relative flex items-end overflow-hidden p-2 font-display font-bold ${
                  immobile ? 'animate-none!' : ''
                } ${forme ?? 'p-0'}`}
              >
                {contenu}
              </span>
            </li>
          )
        }
        return (
          <li key={element.key} className="relative" data-element-cle={element.key}>
            <ElementManquant
              libelle={element.label}
              onJeLAi={() => {
                if (!enCours.has(element.key)) onJeLAi(element)
              }}
              immobile={immobile}
              className={`w-full ${forme ?? 'p-0'} ${enCours.has(element.key) ? 'cursor-wait' : ''}`}
            >
              {contenu}
            </ElementManquant>
          </li>
        )
      })}
      {!toutVoir && suiteRepliable.length > 0 && (
        <li>
          <button
            type="button"
            aria-expanded={false}
            aria-label={`Voir les ${masques.size} autres`}
            onClick={() => setToutVoir(true)}
            className={`flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-textDim/50 text-textDim hover:text-textPrimary ${forme ?? 'aspect-[2/3]'}`}
          >
            <span className="font-display text-section font-bold tabular-nums text-textPrimary">{masques.size}</span>
            <span className="text-secondaire">autres</span>
          </button>
        </li>
      )}
      {repliables.length > 0 && (toutVoir || suiteRepliable.length === 0) && (
        <li className="col-span-full">
          <button type="button" className="btn-secondaire" aria-expanded={toutVoir} onClick={() => setToutVoir(!toutVoir)}>
            {toutVoir ? 'Réduire la liste' : `Voir les ${masques.size} autres`}
          </button>
        </li>
      )}
    </ul>
  )
}

/** How many optional elements not owned show before the "see the others" button. */
const PREMIERS_FACULTATIFS = 8

/** How many missing elements still show after the last one owned. */
const PROCHAINS_VISIBLES = 3

/**
 * The counted elements that fold away: the ones simply missing after the last
 * owned element, past the next few. A wish or an element nothing is owned of
 * yet never folds - the empty series shows whole. Folding a single slot saves nothing.
 */
function suiteARelier(elements: WorkElementDto[]): WorkElementDto[] {
  const comptes = elements.filter((e) => !e.optional)
  const dernier = comptes.findLastIndex((e) => e.state === 'OWNED')
  if (dernier < 0) return []
  const apres = comptes.slice(dernier + 1).filter((e) => e.state === 'MISSING' || e.state === 'UPCOMING')
  const repliables = apres.slice(PROCHAINS_VISIBLES)
  return repliables.length > 1 ? repliables : []
}

/** The columns follow the shape: a square box needs more room than a pocket volume. */
function colonnesPour(forme: string | null): string {
  if (forme === 'aspect-square') return '[grid-template-columns:repeat(auto-fill,minmax(132px,1fr))]'
  if (forme === 'aspect-[16/9]') return '[grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]'
  if (forme === 'aspect-[3/4]') return '[grid-template-columns:repeat(auto-fill,minmax(110px,1fr))]'
  if (forme === null) return 'items-start [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]'
  return '[grid-template-columns:repeat(auto-fill,minmax(78px,1fr))]'
}

/** Fades the bottom of a cover, under the name written on it. */
function Voile({ className }: { className: string }) {
  return <span aria-hidden="true" data-voile="" className={`absolute inset-x-0 bottom-0 h-4/5 bg-linear-to-t to-transparent ${className}`} />
}

function TuileJaquette({
  forme,
  jaquette,
  secours,
  visible,
  estompee,
  nom = false,
}: {
  forme: string | null
  jaquette: string | null
  /** The cover of the work, when the element has none or it does not load. */
  secours?: string | null
  visible: string
  estompee: boolean
  /** The text is a name, longer than a number: its veil climbs higher on the cover. */
  nom?: boolean
}) {
  const repli = (
    <span
      className={`flex w-full items-end bg-neutral-600 p-2 ${forme ?? 'aspect-[2/3]'}`}
    />
  )
  // Rounded like the outline of a missing element, so both read as the same object.
  return (
    <span className={`relative block overflow-hidden rounded-xl shadow-token-sm ${forme ?? ''}`}>
      <Jaquette
        src={jaquette}
        secours={secours}
        repli={repli}
        className={forme ? 'absolute inset-0 h-full w-full object-cover' : 'block h-auto w-full'}
      />
      {!estompee && visible && (jaquette || secours) && <Voile className={nom ? 'from-black/75 via-black/35' : 'from-black/75 via-transparent'} />}
      {!estompee && visible && (
        <span className="absolute inset-x-2 bottom-1.5 font-display text-corps font-bold text-white [text-shadow:0_1px_6px_#000]">
          {visible}
        </span>
      )}
    </span>
  )
}
