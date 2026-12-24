import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { recordExperience } from '@/common/api/experiences'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { PickFromCatalogue } from '@/common/components/pickFromCatalogue/PickFromCatalogue'
import { Squelette } from '@/common/components/Squelette'
import { useJeLAi } from '@/common/hooks/useJeLAi'
import { queryKeys } from '@/common/lib/queryKeys'
import { isoLocal } from '@/common/lib/releaseDate'
import { useToast } from '@/common/lib/toast'
import { stripAround, type ChezToi, type Scene } from './scene'
import { useAccueil } from './useAccueil'
import { Bande } from './Bande'
import { Couverture, Rangee } from './Couvertures'
import { DemandesAmis } from './DemandesAmis'
import { FilAmis } from './FilAmis'
import { aspectDe, type AspectDe } from './formes'
import { YearBand } from './YearBand'
import { useAuth } from '@/common/hooks/useAuth'

/**
 * The home page, "la scène" (lot 258): one thing at a time, its cover lending
 * its colours to the page, the one gesture that goes with it, and the queue of
 * the next scenes. Choosing one shows it; only its button writes. Under it, rows
 * that fill the width: the ideas, what to take next, my collection. The friends
 * have their own column and never mix with the rest (lot 373). Every part folds.
 */
export function HomePage() {
  const a = useAccueil()
  const { compte } = useAuth()
  // A visit account writes nothing: no friend to answer, no activity.
  const membre = !!compte && !compte.invite
  const demandes = (
    <ErrorBoundary part="Demandes d’amis">
      <DemandesAmis actif={membre} />
    </ErrorBoundary>
  )
  const amis = (
    <ErrorBoundary part="Chez tes amis">
      <FilAmis actif={membre} />
    </ErrorBoundary>
  )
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
        {membre && <PickFromCatalogue title="Déjà dans le catalogue" />}
        {amis}
      </div>
    )
  }

  return (
    <section aria-label="Ton accueil" className="flex flex-col gap-10 xl:flex-row xl:gap-12">
      <div className="flex min-w-0 flex-1 flex-col gap-10">
        {demandes}
        {scene && (
          <ScenePrincipale
            scene={scene}
            aspect={aspect(scene.entityTypeId)}
            rang={scenes.indexOf(scene)}
            choisir={setChoisie}
            file={scenes}
            aspectDe={aspect}
          />
        )}

        {/* The ideas take about a minute the first time of the day: their band keeps its place meanwhile.
            When none come, one line says why, not an empty band. */}
        {(a.accueil.idees.length > 0 || a.ideesEnCours) && (
          <Bande titre="Des idées" detail={a.accueil.idees.length > 0 && a.ideesSansIA && 'sans IA'}>
            {a.accueil.idees.length > 0 ? (
              <Rangee objets={a.accueil.idees} aspectDe={aspect} />
            ) : (
              <p className="text-sm text-textDim" aria-live="polite">
                Recherche d’idées…
              </p>
            )}
          </Bande>
        )}

        <ErrorBoundary part="Ton année">
          <YearBand actif={membre} aspectDe={aspect} />
        </ErrorBoundary>

        {a.accueil.aPrendre.length > 0 && (
          <Bande titre="À prendre" lien={{ vers: '/to-buy', texte: 'Mes manques' }}>
            <Rangee objets={a.accueil.aPrendre} aspectDe={aspect} />
          </Bande>
        )}

        {a.accueil.collection.length > 0 && (
          <Bande
            titre="Ta collection"
            detail={a.total != null && `${a.total} ${a.total > 1 ? 'objets' : 'objet'}`}
            lien={{ vers: '/collection', texte: 'Tout voir' }}
          >
            <Rangee objets={a.accueil.collection} aspectDe={aspect} />
          </Bande>
        )}

        {a.ideesAbsentes && a.accueil.idees.length === 0 && (
          <p className="flex flex-wrap items-center gap-2 text-xs text-textDim" aria-live="polite">
            Idées · {a.ideesAbsentes}
            {a.ideesEnEchec && (
              <button type="button" onClick={a.reessayerIdees} className="btn-discret">
                Réessayer
              </button>
            )}
          </p>
        )}
        {a.incomplet && <p className="text-xs text-textDim">Tes lectures, tes parties ou tes tomes n’ont pas pu être chargés : l’accueil en dit moins.</p>}
      </div>
      {amis}
    </section>
  )
}

function ScenePrincipale({
  scene,
  aspect,
  rang,
  choisir,
  file,
  aspectDe,
}: {
  scene: Scene
  aspect: string
  rang: number
  choisir: (i: number) => void
  file: Scene[]
  aspectDe: AspectDe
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
    <section aria-label={`À la une : ${scene.titre}`} className="grid items-start gap-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
      <Link to={`/entity/${scene.entityId}`} aria-label={`Ouvrir ${scene.titre}`} className="shrink-0">
        <Couverture
          objet={scene}
          aspect={aspect}
          className={`${aspect === 'aspect-square' ? 'h-40 sm:h-72 lg:h-[19rem]' : 'h-48 sm:h-80 lg:h-[25rem]'} shadow-2xl`}
        />
      </Link>

      <div className="flex min-w-0 flex-col lg:pt-4">
        <p className="text-textDim surtitre">
          {scene.etiquette}
          {file.length > 1 && ` · ${rang + 1} sur ${file.length}`}
        </p>
        <h1 className="mt-2 font-display text-5xl leading-[0.9] font-bold tracking-[-0.04em] break-words lg:text-6xl 2xl:text-[5rem]">{scene.titre}</h1>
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
        {file.length > 1 && (
          <nav aria-label="Ensuite" className="mt-6">
            <ul className="flex flex-wrap gap-2.5">
              {file.map((s, i) => (
                <li key={s.cle}>
                  <button
                    type="button"
                    onClick={() => choisir(i)}
                    aria-pressed={i === rang}
                    aria-label={`${s.titre}, ${s.resume}`}
                    title={`${s.titre}, ${s.resume}`}
                    className={`block rounded ring-offset-2 ring-offset-background ${i === rang ? 'ring-3 ring-accent' : 'hover:ring-2 hover:ring-lineStrong'}`}
                  >
                    <Couverture objet={s} aspect={aspectDe(s.entityTypeId)} className="h-16 lg:h-20" />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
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
  const { before, shown, after } = stripAround(chezToi.numeros, chezToi.prochain)
  return (
    <div className="mt-6">
      <p className="mb-2 text-textDim surtitre">{chezToi.titre}</p>
      <ol className="flex flex-wrap items-end gap-1.5" aria-label={chezToi.titre}>
        {before > 0 && <li className="self-center pr-1 text-sm text-textDim">+{before}</li>}
        {shown.map((n) =>
          n === chezToi.prochain ? (
            <li
              key={n}
              aria-label={`Le prochain : ${n}`}
              className="flex h-14 w-10 items-end justify-center rounded-sm border-2 border-dashed border-accent pb-1 font-display text-sm font-bold text-accent"
            >
              {n}
            </li>
          ) : (
            <li key={n} className="flex h-14 w-10 items-end justify-center rounded-sm bg-surface pb-1 font-display text-sm font-bold">
              {n}
            </li>
          ),
        )}
        {after > 0 && <li className="self-center pl-1 text-sm text-textDim">+{after}</li>}
      </ol>
    </div>
  )
}

/** A new account: three ways to put the first cover there. */
function AccueilVide() {
  return (
    <div className="flex flex-col justify-between gap-6 bg-surface p-8 lg:flex-row lg:items-end">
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
