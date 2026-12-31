import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChoixCategorie } from '@/common/components/ChoixCategorie'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { ErrorBoundary } from '@/common/components/ErrorBoundary'
import { Squelette } from '@/common/components/Squelette'
import { Couverture } from '@/common/components/Tuile'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { Rangee, type Objet } from '@/common/components/Rangee'
import { NEWCOMER } from '@/common/hooks/useIdees'
import { usePremiereVisite } from '@/common/lib/motion'
import { naviguerAvecVol } from '@/common/lib/volJaquette'
import { workKey } from '@/common/lib/workKey'
import { useAuth } from '@/common/hooks/useAuth'
import { useWishlist } from '@/common/hooks/useWishlist'
import { COVER_IMAGE_ATTRIBUTE_KEY } from '@/common/lib/coverImage'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import { ArrivalSteps, ChooseCollections } from './Arrival'
import { ArrivalEnd } from './ArrivalEnd'
import { CHOICE_STEP, chosenTypes, END_STEP } from '@/common/lib/arrivalSteps'
import { Bande } from './Bande'
import { rowsByWork, rowTitle, type Mine, type Reco } from './composeHome'
import { DemandesAmis } from './DemandesAmis'
import { Featured } from './Featured'
import { FilAmis } from './FilAmis'
import { FEATURED_COVER } from './formes'
import { Newcomer } from './Newcomer'
import { RegisterBar } from './RegisterBar'
import { useAccueil } from './useAccueil'
import { usePitch } from './usePitch'
import type { ToRegister } from '@/common/hooks/useRegister'

const ROW = 12
/** Rows of ideas by liked work: more would push the collection out of reach. */
const MAX_ROWS = 4

/**
 * The home page (lot 506): what to discover, from what one has. One idea
 * large, with its three answers; under it the other ideas, what one is reading
 * and the last arrivals. With almost nothing owned, it first asks what one has.
 * The friends keep their own column and never mix with the rest.
 */
export function HomePage() {
  const a = useAccueil()
  const { compte } = useAuth()
  // A visit account writes nothing: no friend to answer, no activity.
  const membre = !!compte && !compte.invite
  const wishlist = useWishlist()
  const [params] = useSearchParams()
  const asked = membre ? params.get('etape') : null
  const [typeId, setTypeId] = useState<string | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  /** The cover or button that opened the bar: the focus goes back there. */
  const opener = useRef<HTMLElement | null>(null)
  const [registering, setRegistering] = useState<ToRegister | null>(null)

  /** The cover that goes from the first question to the step it opens. */
  const [front, setFront] = useState<{ cover: string; key: string } | null>(null)

  const { mine, recos, reading, collection } = a.home
  const usedTypes = a.types.filter((t) => mine.some((m) => m.entityTypeId === t.id))
  // The last work of a category can go while it is chosen.
  const filter = usedTypes.length > 1 && usedTypes.some((t) => t.id === typeId) ? typeId : null
  const ofType = (x: { entityTypeId: string | null }) => !filter || x.entityTypeId === filter
  const shown = recos.filter(ofType)
  const picked = shown.find((r) => workKey(r) === chosen)
  const featured: Reco | undefined = picked ?? shown[0]
  const newcomer = mine.length < NEWCOMER
  const collections = compte?.preferences?.collections
  const myTypes = chosenTypes(a.types, collections)
  const step = a.types.find((t) => t.code === asked)
  // One category: nothing to choose.
  const choosing = membre && a.types.length > 1 && (asked === CHOICE_STEP || (newcomer && !step && !!compte.preferences && !collections))
  const ending = asked === END_STEP && !choosing && mine.length > 0
  const { pitch, writing } = usePitch(newcomer ? undefined : featured, shown)
  usePleinCadre(newcomer ? (mine[0]?.cover ?? front?.cover) : (featured?.imageUrl ?? collection[0]?.couverture), { fondSeul: true })

  // One more first work: the page asks for the next one, or becomes the full page. Its title says so.
  const page = useRef<HTMLDivElement>(null)
  const before = useRef<number>(undefined)
  const count = a.chargement ? undefined : mine.length
  useEffect(() => {
    if (before.current !== undefined && (step || before.current < NEWCOMER) && count !== undefined && count > before.current) {
      page.current?.querySelector('h1')?.focus({ preventScroll: true })
      // Going down the covers of a category, one keeps one's place.
      if (!step) window.scrollTo({ top: 0 })
    }
    before.current = count
  }, [count, step])

  // A new step is a new page.
  const stage = choosing ? CHOICE_STEP : ending ? END_STEP : step?.code
  const seenStage = usePremiereVisite(`arrivee:${stage ?? ''}`) ? undefined : ''
  const stageBefore = useRef(stage)
  useEffect(() => {
    if (stageBefore.current === stage) return
    stageBefore.current = stage
    setRegistering(null)
    page.current?.querySelector('h1')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [stage])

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

  const typeOf = (reco: Reco) => a.types.find((t) => t.id === reco.entityTypeId)

  function openBar(work: ToRegister) {
    opener.current = document.activeElement as HTMLElement | null
    setRegistering(work)
  }
  function closeBar() {
    setRegistering(null)
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
  }
  /** In the arrival, the cover flies from the bar to the row of what is already added. */
  function added(work: ToRegister) {
    const stays = step || mine.length + 1 < NEWCOMER
    const cover = stays ? page.current?.querySelector<HTMLElement>('[role="dialog"] [data-face]') : null
    const place = JSON.stringify(workKey({ entityTypeId: work.type.id, title: work.title }))
    naviguerAvecVol(cover ?? null, closeBar, `[data-ajoute=${place}] [data-face]`)
  }
  function register(reco: Reco) {
    const type = typeOf(reco)
    if (type) openBar({ title: reco.title, type, cover: reco.imageUrl, attributes: reco.attributes })
  }
  function want(reco: Reco) {
    wishlist.add({
      entityTypeId: reco.entityTypeId,
      title: reco.title,
      attributes: { ...reco.attributes, [COVER_IMAGE_ATTRIBUTE_KEY]: reco.imageUrl },
      // A series is wished by its volumes: the first one starts it.
      ...(collecteParTome(typeOf(reco)?.code) && { volumeNumber: 1 }),
    })
  }
  function feature(key: string) {
    setChosen(key)
    window.scrollTo({ top: 0 })
  }
  const asCover = (reco: Reco, sousTitre: string): Objet => ({
    cle: workKey(reco),
    titre: reco.title,
    sousTitre,
    couverture: reco.imageUrl,
    entityTypeId: reco.entityTypeId,
    lien: '',
  })

  const bar = registering && <RegisterBar key={`${registering.type.id} ${registering.title}`} work={registering} onClose={closeBar} onAdded={() => added(registering)} />

  if (choosing) {
    return (
      <div ref={page} data-deja-vue={seenStage}>
        <ChooseCollections types={a.types} chosen={collections ?? []} onCover={setFront} />
      </div>
    )
  }
  if (ending) {
    return (
      <div ref={page} data-deja-vue={seenStage}>
        <ArrivalEnd collection={collection} recos={recos} searchingIdeas={a.ideas.enCours} />
      </div>
    )
  }
  if (step) {
    return (
      <div ref={page} data-deja-vue={seenStage} className={`flex flex-col gap-8 ${registering ? 'pb-56 lg:pb-32' : ''}`}>
        <ArrivalSteps steps={myTypes.includes(step) ? myTypes : [step, ...myTypes]} current={step} mine={mine} />
        <Newcomer key={step.id} step landing={front?.key} mine={mine.filter((m) => m.entityTypeId === step.id)} types={[step]} onPick={openBar} />
        {bar}
      </div>
    )
  }

  const others = shown.filter((r) => r !== featured)
  const byWork = newcomer ? rowsByWork(recos, 1) : rowsByWork(others.slice(ROW), 3).slice(0, MAX_ROWS)
  const rows = byWork.map(({ work, recos: ideas }) => (
    <Bande key={work.entityId} titre={rowTitle(work)} entete={<RowTitle work={work} />}>
      <Rangee
        objets={ideas.map((r) => asCover(r, ''))}
        onPick={(key) => (newcomer ? register(recos.find((r) => workKey(r) === key)!) : feature(key))}
      />
    </Bande>
  ))

  return (
    <section ref={page} aria-label="Ton accueil" className={`flex flex-col gap-10 xl:flex-row xl:gap-14 ${registering ? 'pb-56 lg:pb-32' : ''}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-11">
        <ErrorBoundary part="Demandes d’amis">
          <DemandesAmis actif={membre} />
        </ErrorBoundary>
        {newcomer ? (
          <Newcomer mine={mine} types={myTypes} onPick={openBar} />
        ) : (
          <div className="flex flex-col gap-6">
            <ChoixCategorie types={usedTypes} choisi={filter} onChoisir={setTypeId} />
            {featured ? (
              <Featured
                reco={featured}
                type={typeOf(featured)}
                pitch={pitch}
                writing={writing}
                focus={!!picked}
                busy={wishlist.isPending}
                onHave={() => register(featured)}
                onWant={() => want(featured)}
                onDismiss={() => a.ideas.dismiss(featured)}
              />
            ) : (
              <h1 tabIndex={-1} className="sr-only">Accueil</h1>
            )}
          </div>
        )}

        {/* The first ideas of the day can take a minute: they keep their place meanwhile. */}
        {recos.length === 0 && a.ideas.enCours && (
          <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
            {!newcomer && <div className={`squelette ${FEATURED_COVER}`} />}
            <p className="text-textDim" aria-live="polite">
              Recherche d’idées…
            </p>
          </div>
        )}
        {!newcomer && others.length > 0 && (
          <Bande titre="Aussi pour toi" detail={a.ideas.sansIA && 'sans IA'}>
            <Rangee
              objets={others.slice(0, ROW).map((r) => asCover(r, r.from.length > 0 ? `Comme ${r.from[0].title}` : r.why))}
              onPick={feature}
            />
          </Bande>
        )}
        {newcomer && rows}
        {!newcomer && reading.some(ofType) && (
          <Bande titre="En cours">
            <Rangee objets={reading.filter(ofType).slice(0, ROW)} />
          </Bande>
        )}
        {!newcomer && rows}
        {/* Without an idea to show, the page still opens on something of mine. */}
        {!newcomer && !featured && (
          <Bande titre="Ta collection" lien={{ vers: '/collection', texte: 'Tout voir' }}>
            <Rangee objets={collection.filter(ofType).slice(0, ROW)} />
          </Bande>
        )}

        {a.ideas.absence && recos.length === 0 && (
          <p className="flex flex-wrap items-center gap-2 text-xs text-textDim" aria-live="polite">
            Idées · {a.ideas.absence}
            {a.ideas.enEchec && (
              <button type="button" onClick={a.ideas.reessayer} className="btn-discret">
                Réessayer
              </button>
            )}
          </p>
        )}
        {a.incomplet && <p className="text-xs text-textDim">Tes notes et tes lectures n’ont pas pu être chargées : l’accueil en dit moins.</p>}
      </div>
      <ErrorBoundary part="Tes amis">
        <FilAmis actif={membre} />
      </ErrorBoundary>
      {bar}
    </section>
  )
}

/** "Tu as mis 9 à Berserk", with the cover of the work and the rating in colour. */
function RowTitle({ work }: { work: Mine }) {
  return (
    <>
      <Couverture objet={{ titre: '', couverture: work.cover }} aspect="aspect-[7/10]" className="mr-1.5 h-12 shrink-0" />
      <span>
        {work.rating !== null ? (
          <>
            Tu as mis <span className="text-accentText">{work.rating}</span> à {work.title}
          </>
        ) : (
          rowTitle(work)
        )}
      </span>
    </>
  )
}
