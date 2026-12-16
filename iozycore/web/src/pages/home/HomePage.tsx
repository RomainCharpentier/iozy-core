import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { recordExperience } from '@/common/api/experiences'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { Jaquette } from '@/common/components/Jaquette'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { Squelette } from '@/common/components/Squelette'
import { useJeLAi } from '@/common/hooks/useJeLAi'
import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { useToast } from '@/common/lib/toast'
import type { EntityTypeDto } from '@/common/types/api'
import type { ChezToi, Objet, Scene } from './scene'
import { useAccueil } from './useAccueil'
import { DemandesAmis } from './DemandesAmis'
import { MurActivite } from './MurActivite'
import { useAuth } from '@/common/hooks/useAuth'

/**
 * The home page, "la scène" (lot 258): one thing at a time in full frame,
 * its cover lending its colours to the page, the one gesture that goes with
 * it; the queue of the next scenes beside it; under it what to take next,
 * ideas and the collection, the last arrived first. Choosing a scene in the queue (or with
 * the arrows) shows it; only its button writes.
 */
export function HomePage() {
  const a = useAccueil()
  const { compte } = useAuth()
  // A visit account writes nothing: no friend to answer, no activity.
  const membre = !!compte && !compte.invite
  const demandes = <DemandesAmis actif={membre} />
  const [choisie, setChoisie] = useState(0)
  const { scenes } = a.accueil
  const scene = scenes[Math.min(choisie, Math.max(scenes.length - 1, 0))] as Scene | undefined
  usePleinCadre(scene?.couverture ?? a.accueil.collection[0]?.couverture)
  const aspect = aspectDe(a.types)

  if (a.erreur) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorBanner message={`Ton accueil n'a pas pu être chargé : ${a.erreur.message}`} />
        <button type="button" onClick={a.reessayer} disabled={a.reessaiEnCours} className="btn-secondaire">
          {a.reessaiEnCours ? 'Nouvelle tentative…' : 'Réessayer'}
        </button>
      </div>
    )
  }
  if (a.chargement) {
    return (
      <div aria-busy="true" aria-label="Chargement de ton accueil" className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Squelette lignes={8} />
        <Squelette lignes={6} />
      </div>
    )
  }
  if (a.accueil.possedees === 0 && a.accueil.aPrendre.length === 0) {
    return (
      <div className="flex flex-col gap-10">
        {demandes}
        <AccueilVide />
        <MurActivite actif={membre} />
      </div>
    )
  }

  const bandes = [
    { titre: 'À prendre', objets: a.accueil.aPrendre, lien: { vers: '/to-buy', texte: 'Mes manques' } },
    { titre: 'Des idées', objets: a.accueil.idees, lien: null },
    // The ideas take about a minute the first time of the day: their band keeps its place meanwhile.
    // When none come, one line says why under the bands, not an empty half of the page.
  ].filter((b) => b.objets.length > 0 || (b.titre === 'Des idées' && a.ideesEnCours))

  return (
    <section aria-label="Ton accueil" className="flex flex-col gap-10">
      {demandes}
      {scene && (
        <ScenePrincipale
          scene={scene}
          aspect={aspect(scene.entityTypeId)}
          rang={scenes.indexOf(scene)}
          total={scenes.length}
          choisir={setChoisie}
          file={scenes}
          aspectDe={aspect}
        />
      )}

      <MurActivite actif={membre} />

      {bandes.length > 0 && (
        <div className={`grid gap-8 ${bandes.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {bandes.map((b) => (
            <section key={b.titre} aria-label={b.titre} className="min-w-0">
              <div className="mb-3 flex min-h-11 items-center gap-3">
                <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">{b.titre}</h2>
                {b.lien && (
                  <Link to={b.lien.vers} className="ml-auto inline-flex min-h-11 items-center text-sm text-textDim hover:text-textPrimary">
                    {b.lien.texte} →
                  </Link>
                )}
              </div>
              {b.objets.length > 0 ? (
                <Rangee objets={b.objets} aspectDe={aspect} />
              ) : (
                <p className="text-sm text-textDim" aria-live="polite">
                  Recherche d’idées…
                </p>
              )}
            </section>
          ))}
        </div>
      )}

      {a.ideesAbsentes && a.accueil.idees.length === 0 && (
        <p className="-mt-6 flex flex-wrap items-center gap-2 text-xs text-textDim" aria-live="polite">
          Idées · {a.ideesAbsentes}
          {a.ideesEnEchec && (
            <button type="button" onClick={a.reessayerIdees} className="btn-discret">
              Réessayer
            </button>
          )}
        </p>
      )}

      {a.accueil.collection.length > 0 && (
        <section aria-label="Ta collection" className="min-w-0">
          <div className="mb-3 flex min-h-11 items-center gap-3">
            <h2 className="font-display text-bloc font-bold tracking-[-0.03em] text-textPrimary">Ta collection</h2>
            {a.total != null && (
              <span className="text-sm text-textDim">
                {a.total} {a.total > 1 ? 'objets' : 'objet'}
              </span>
            )}
            <Link to="/collection" className="ml-auto inline-flex min-h-11 items-center text-sm text-textDim hover:text-textPrimary">
              Tout voir →
            </Link>
          </div>
          <ul className="flex gap-2 overflow-hidden">
            {a.accueil.collection.map((o) => (
              <li key={o.cle} className="shrink-0">
                <Link to={o.lien} aria-label={o.titre} className="block">
                  <Couverture objet={o} aspect={aspect(o.entityTypeId)} className="h-28 lg:h-32" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {a.incomplet && <p className="text-xs text-textDim">Tes lectures, tes parties ou tes tomes n’ont pas pu être chargés : l’accueil en dit moins.</p>}
    </section>
  )
}

/** The cover shape of each type, by id: portrait by default. */
function aspectDe(types: EntityTypeDto[]) {
  const parId = new Map(types.map((t) => [t.id, declaredAspectClassName(t)]))
  return (id: string | null) => (id ? parId.get(id) : null) ?? 'aspect-[2/3]'
}

function Couverture({ objet, aspect, className }: { objet: { titre: string; couverture: string | null; secours?: string | null }; aspect: string; className: string }) {
  return (
    <div className={`${aspect} ${className} overflow-hidden rounded bg-surface`}>
      <Jaquette
        src={objet.couverture}
        secours={objet.secours}
        className="h-full w-full object-cover"
        repli={<span className="flex h-full items-end p-2 text-xs font-semibold text-textDim">{objet.titre}</span>}
      />
    </div>
  )
}

function ScenePrincipale({
  scene,
  aspect,
  rang,
  total,
  choisir,
  file,
  aspectDe,
}: {
  scene: Scene
  aspect: string
  rang: number
  total: number
  choisir: (i: number) => void
  file: Scene[]
  aspectDe: (id: string | null) => string
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const jeLAi = useJeLAi()
  const vecu = useMutation({
    mutationFn: (x: { entityId: string; experienceType: string }) =>
      recordExperience({ entityId: x.entityId, experienceType: x.experienceType, occurredAt: isoLocal(new Date()) }),
    onSuccess: () => {
      toast(`${scene.titre} : noté pour aujourd’hui`)
      void queryClient.invalidateQueries({ queryKey: ['experiences'] })
      void queryClient.invalidateQueries({ queryKey: queryKeys.friendsActivity })
    },
    onError: (error) => toast(`Impossible de le noter : ${error.message}`),
  })
  const action = scene.action
  const enCours = jeLAi.isPending || vecu.isPending

  function agir() {
    if (!action) return
    if (action.type === 'jeLAi')
      jeLAi.mutate(action.ligne, { onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.works.pocket }) })
    else vecu.mutate(action)
  }

  return (
    <section aria-label={`À la une : ${scene.titre}`} className="grid items-start gap-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_16rem] lg:gap-10">
      <Link to={`/entity/${scene.entityId}`} aria-label={`Ouvrir ${scene.titre}`} className="shrink-0">
        <Couverture
          objet={scene}
          aspect={aspect}
          className={`${aspect === 'aspect-square' ? 'h-40 sm:h-72 lg:h-[25rem]' : 'h-48 sm:h-80 lg:h-[31rem]'} shadow-2xl`}
        />
      </Link>

      <div className="flex min-w-0 flex-col lg:pt-4">
        <p className="text-textDim surtitre">
          {scene.etiquette}
          {total > 1 && ` · ${rang + 1} sur ${total}`}
        </p>
        <h1 className="mt-2 font-display text-5xl leading-[0.9] font-bold tracking-[-0.04em] break-words lg:text-[5rem]">{scene.titre}</h1>
        {scene.phrase && <p className="mt-3 max-w-[34ch] text-lg">{scene.phrase}</p>}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {action && (
            <button type="button" onClick={agir} disabled={enCours} className="btn-primaire">
              {action.libelle}
            </button>
          )}
          <Link to={`/entity/${scene.entityId}`} className="btn-secondaire">
            Ouvrir la fiche
          </Link>
        </div>
        {scene.chezToi && <ChezToiBloc chezToi={scene.chezToi} />}
        {total > 1 && (
          <div className="mt-5 flex items-center gap-2 lg:hidden">
            <button type="button" onClick={() => choisir((rang - 1 + total) % total)} aria-label="Précédente" className="btn-discret h-11 w-11 justify-center">
              <ChevronLeft aria-hidden="true" size={18} />
            </button>
            <button type="button" onClick={() => choisir((rang + 1) % total)} aria-label="Suivante" className="btn-discret h-11 w-11 justify-center">
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>
        )}
      </div>

      {total > 1 && (
        <nav aria-label="Ensuite" className="hidden lg:block lg:pt-4">
          <p className="mb-2 text-textDim surtitre">Ensuite</p>
          <ul className="flex flex-col gap-1">
            {file.map((s, i) => (
              <li key={s.cle}>
                <button
                  type="button"
                  onClick={() => choisir(i)}
                  aria-pressed={i === rang}
                  className={`-mx-2 grid w-[calc(100%+1rem)] grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 rounded-xl p-2 text-left ${i === rang ? 'bg-surface' : 'hover:bg-surface/60'}`}
                >
                  <span className="flex justify-center">
                    <Couverture objet={s} aspect={aspectDe(s.entityTypeId)} className="h-16" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.titre}</span>
                    <span className="block truncate text-sm text-textDim">{s.resume}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  )
}

/** What one has of the work: its numbered elements and the empty place of the next, or what one lived. */
function ChezToiBloc({ chezToi }: { chezToi: ChezToi }) {
  if (chezToi.type === 'faits') {
    return (
      <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
        {chezToi.faits.map((f) => (
          <div key={f.petit} className="flex flex-col-reverse">
            <dt className="text-xs text-textDim">{f.petit}</dt>
            <dd className="font-display text-xl font-bold">{f.grand}</dd>
          </div>
        ))}
      </dl>
    )
  }
  const MAX = 9
  const vus = chezToi.numeros.slice(-MAX)
  const caches = chezToi.numeros.length - vus.length
  return (
    <div className="mt-6">
      <p className="mb-2 text-textDim surtitre">{chezToi.titre}</p>
      <ol className="flex flex-wrap items-end gap-1.5" aria-label={chezToi.titre}>
        {caches > 0 && <li className="self-center pr-1 text-sm text-textDim">+{caches}</li>}
        {vus.map((n) => (
          <li key={n} className="flex h-14 w-10 items-end justify-center rounded-sm bg-surface pb-1 font-display text-sm font-bold">
            {n}
          </li>
        ))}
        {chezToi.prochain != null && (
          <li
            aria-label={`Le prochain : ${chezToi.prochain}`}
            className="flex h-14 w-10 items-end justify-center rounded-sm border-2 border-dashed border-accent pb-1 font-display text-sm font-bold text-accent"
          >
            {chezToi.prochain}
          </li>
        )}
      </ol>
    </div>
  )
}

function Rangee({ objets, aspectDe }: { objets: Objet[]; aspectDe: (id: string | null) => string }) {
  return (
    <ul className="flex gap-3 overflow-hidden">
      {objets.map((o) => (
        <li key={o.cle} className="w-24 shrink-0">
          <Link to={o.lien} className="block">
            <Couverture objet={o} aspect={aspectDe(o.entityTypeId)} className="h-28" />
            <span className="mt-1.5 line-clamp-2 text-xs font-semibold">{o.titre}</span>
            {o.sousTitre && <span className="line-clamp-2 text-xs text-textDim">{o.sousTitre}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** A new account: one big place for the first cover, and three ways to put it there. */
function AccueilVide() {
  return (
    <div className="flex min-h-[28rem] flex-col justify-end gap-6 bg-surface p-8 lg:min-h-[40rem]">
      <p aria-hidden="true" className="font-display text-[10rem] leading-[0.8] font-medium text-textDim">
        +
      </p>
      <h1 className="font-display text-5xl leading-[0.95] font-bold tracking-[-0.04em] text-textPrimary">
        Ta première jaquette
        <br />
        ira ici.
      </h1>
      <div className="flex flex-wrap gap-2.5">
        <Link to="/add" className="btn-primaire">
          Chercher un titre
        </Link>
        <Link to="/scan" className="btn-secondaire">
          Scanner un code
        </Link>
        <Link to="/import-photo" className="btn-secondaire">
          Photographier mon étagère
        </Link>
      </div>
    </div>
  )
}
