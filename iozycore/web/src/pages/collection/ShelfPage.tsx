import { useCallback, useMemo, useRef } from 'react'
import { BarChart3, CalendarCheck, Heart, Layers, Library, SlidersHorizontal, X } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { NombreAnime } from '@/common/components/NombreAnime'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { numeroDe } from '@/common/lib/attributsTome'
import { CollectionFilters } from './CollectionFilters'
import { BarreVues } from './BarreVues'
import { ChampFiltre, ChercherAilleurs, RienPourCeTexte } from './ChampFiltre'
import { ChiffresCollection } from './ChiffresCollection'
import { AplatClassement, CategoriesClassement, ListesClassement } from './AfficheClassement'
import { ClassementCollection } from './ClassementCollection'
import { BasculeAffichage } from './BasculeAffichage'
import { GrilleJaquettes } from './GrilleJaquettes'
import { deplacer, sortirLesDos } from './mouvement'
import { LignesCollection } from './LignesCollection'
import { RattrapageEditeurs } from './RattrapageEditeurs'
import { RattrapageJaquettes } from './RattrapageJaquettes'
import { SalleCollection } from './SalleCollection'
import {
  compterLesTitresParType,
  correspondAuFiltre,
  matchesCompletionFilter,
  ordonnerLesTypes,
} from './shelfTiles'
import { couvertureDuMoment, indexerVenues } from './venues'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { AjouterAutrement } from '@/common/components/AjouterAutrement'
import { ChoixCategorie } from '@/common/components/ChoixCategorie'
import { useObjetsCollection } from './useObjetsCollection'
import { useOuvrirOeuvre } from './useOuvrirOeuvre'
import {
  usePreferencesCollection,
  type AffichageCollection,
  type FiltreCollection,
} from '@/common/lib/preferencesCollection'

import { useAuth } from '@/common/hooks/useAuth'
import { PageAffiche } from '@/common/components/PageAffiche'
import { EtatVide } from '@/common/components/EtatVide'
import { useDonneesCollection } from './useDonneesCollection'
import { useFiltresCollection } from './useFiltresCollection'
import { SqueletteGrille } from '@/common/components/Squelette'

const RETOUR_COLLECTION = { to: '/collection', libelle: 'Collection' }

const OUTIL = 'relative flex size-11 shrink-0 sm:size-13 items-center justify-center rounded-full bg-surface hover:bg-surface2'

/** An empty screen names what is empty; the button under it is the way out. */
function messageVide(filtre: FiltreCollection, filtresActifs: boolean): string {
  if (filtresActifs) return 'Rien ne correspond à ces filtres.'
  if (filtre === 'completer') return 'Rien à compléter.'
  if (filtre === 'suivies') return 'Aucune œuvre suivie.'
  if (filtre === 'envies') return 'Aucune envie en cours.'
  return "Rien ici pour l'instant."
}

/**
 * My collection (owner's mockup, 2026-12-29): one large field, the categories,
 * how many objects one has, and every work on full-width shelves, with its
 * volumes from the back. The other ways to look at it (covers of one size,
 * compact, list, ranking) are one click away.
 *
 * <p>Nothing here assumes a universe: the order of the categories comes from the
 * data (see ordonnerLesTypes); with one category, there is nothing to choose
 * between, and with no series, no "À compléter".
 */
export function ShelfPage() {
  const { compte } = useAuth()
  const filtres = useFiltresCollection()
  const preferences = usePreferencesCollection()
  // The figures unfold under the figure (A-26); in the address, so that Back folds them.
  const [parametres, setParametres] = useSearchParams()
  const chiffres = parametres.has('chiffres')
  const classement = parametres.get('vue') === 'classement'
  const basculerChiffres = () =>
    setParametres((avant) => {
      const apres = new URLSearchParams(avant)
      if (chiffres) apres.delete('chiffres')
      else apres.set('chiffres', '1')
      return apres
    })
  const { search } = useLocation()
  const zone = useRef<HTMLDivElement>(null)

  const donnees = useDonneesCollection()
  const { entities: allEntities, entityTypes, ownerships, wishlist, progression } = donnees
  const { etats, manquants, objetDe, contient } = useObjetsCollection(donnees, preferences.filtre)
  const venues = useMemo(() => indexerVenues(ownerships, wishlist.entries), [ownerships, wishlist.entries])

  // The order of the rooms is computed on the WHOLE collection, before any filter,
  // the tag included: a filter must not move a room, nor take its name away.
  const titresParType = useMemo(
    () =>
      compterLesTitresParType(
        allEntities.filter((e) => {
          const etat = etats.get(e.id)
          return etat ? correspondAuFiltre(etat, 'tout') : false
        }),
      ),
    [allEntities, etats],
  )
  const presentes = useMemo(() => ordonnerLesTypes(entityTypes, titresParType).filter((t) => titresParType.has(t.id)), [entityTypes, titresParType])
  // In the address: opening a work and coming back finds it again. A category left empty chooses nothing.
  const categorie = presentes.find((t) => t.id === parametres.get('categorie'))?.id ?? null
  const choisirCategorie = (typeId: string | null) =>
    setParametres(
      (avant) => {
        const apres = new URLSearchParams(avant)
        if (typeId) apres.set('categorie', typeId)
        else apres.delete('categorie')
        return apres
      },
      { replace: true },
    )

  const [objetsPossedes, titresPossedes] = useMemo(() => {
    const ici = new Set(allEntities.filter((e) => !categorie || e.entityTypeId === categorie).map((e) => e.id))
    const possedes = ownerships.filter((o) => o.status === 'OWNED' && ici.has(o.entityId))
    return [possedes.length, new Set(possedes.map((o) => o.entityId)).size]
  }, [allEntities, ownerships, categorie])
  usePleinCadre(
    useMemo(() => couvertureDuMoment(allEntities.filter((e) => !categorie || e.entityTypeId === categorie), venues), [allEntities, categorie, venues]),
    { fondSeul: true },
  )

  /** The works that THIS filter keeps. The tag applies to all: it is set on the
   *  work, owned or not. */
  const retenuesPour = useCallback(
    (filtre: FiltreCollection) =>
      allEntities.filter((e) => {
        if (categorie && e.entityTypeId !== categorie) return false
        const etat = etats.get(e.id)
        if (!etat || !correspondAuFiltre(etat, filtre, (manquants.get(e.id) ?? 0) > 0)) return false
        if (!filtres.porteLeTag(e) || !contient(e, filtres.texte)) return false
        return !etat.possede || matchesCompletionFilter(e, filtres.status, progression)
      }),
    [allEntities, etats, manquants, filtres, contient, categorie, progression],
  )

  const comptes = useMemo(
    () => ({
      tout: retenuesPour('tout').length,
      completer: retenuesPour('completer').length,
      suivies: retenuesPour('suivies').length,
      envies: retenuesPour('envies').length,
    }),
    [retenuesPour],
  )

  // "À compléter" only speaks to what has volumes. A remembered filter must not
  // leave a collection of games on a choice it no longer sees.
  const avecCompleter = useMemo(
    () => allEntities.some((e) => (!categorie || e.entityTypeId === categorie) && e.variants.some((v) => numeroDe(v) !== null) && etats.get(e.id)?.possede),
    [allEntities, etats, categorie],
  )
  const filtre: FiltreCollection = preferences.filtre === 'completer' && !avecCompleter ? 'tout' : preferences.filtre

  // By title; "À compléter" starts with the shortest list.
  const triees = useMemo(
    () =>
      retenuesPour(filtre).sort(
        (a, b) =>
          (filtre === 'completer' ? (manquants.get(a.id) ?? 0) - (manquants.get(b.id) ?? 0) : 0) ||
          a.title.localeCompare(b.title, 'fr', { numeric: true }),
      ),
    [retenuesPour, filtre, manquants],
  )
  // The tools of a category work on all that one owns of it, never on what is filtered.
  const seule = entityTypes.find((t) => t.id === (categorie ?? (presentes.length === 1 ? presentes[0].id : null)))
  const possedeesIci = useMemo(() => allEntities.filter((e) => e.entityTypeId === seule?.id && etats.get(e.id)?.possede), [allEntities, etats, seule?.id])

  const enListe = preferences.affichage === 'lignes'
  const enJaquettes = preferences.affichage === 'jaquettes'

  const salles = useMemo(
    () =>
      ordonnerLesTypes(entityTypes, titresParType)
        .map((entityType) => ({ entityType, objets: triees.filter((e) => e.entityTypeId === entityType.id).map(objetDe) }))
        .filter((salle) => salle.objets.length > 0),
    [entityTypes, titresParType, triees, objetDe],
  )

  /**
   * True only when EVERYTHING that a number depends on has arrived.
   *
   * A count is computed on `data ?? []`: as long as one single one of these
   * queries has not answered, it is zero - and the screen then announces an
   * empty collection to someone who has one (observed by freezing the API).
   */
  const isLoading = donnees.chargement
  const affiches = triees.length
  const vide = messageVide(filtre, filtres.nombreActifs > 0)

  const ouvrir = useOuvrirOeuvre({
    entities: allEntities,
    // The filter typed is in the address: going back finds it again.
    retour: { ...RETOUR_COLLECTION, to: `${RETOUR_COLLECTION.to}${search}` },
    zone,
    pret: !isLoading && salles.length > 0,
  })

  const choisirFiltre = (suivant: FiltreCollection) =>
    deplacer(zone.current, () => preferences.definir({ filtre: suivant }))

  const choisirAffichage = (suivant: AffichageCollection) => {
    if (classement)
      setParametres((avant) => {
        const apres = new URLSearchParams(avant)
        apres.delete('vue')
        return apres
      })
    if (suivant === preferences.affichage) return
    deplacer(zone.current, () => preferences.definir({ affichage: suivant }), sortirLesDos)
  }

  const bascule = (
    <BasculeAffichage
      affichage={preferences.affichage}
      onChoisir={choisirAffichage}
      classement={classement}
      onClassement={() =>
        setParametres((avant) => {
          const apres = new URLSearchParams(avant)
          apres.set('vue', 'classement')
          return apres
        })
      }
    />
  )
  const erreurs = donnees.erreurs.map((message) => <ErrorBanner key={message} message={message} />)

  if (classement)
    return (
      <PageAffiche
        affiche={
          <>
            <AplatClassement />
            <CategoriesClassement />
            <ListesClassement className="hidden lg:flex" />
            <div className="flex">{bascule}</div>
          </>
        }
      >
        {erreurs}
        <ClassementCollection />
        <ListesClassement className="mt-8 flex lg:hidden" />
      </PageAffiche>
    )

  return (
    <div data-champ-de-page="" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <h1 className="mr-4 font-display text-[clamp(2.5rem,3.6vw,3.5rem)] leading-none font-bold tracking-[-0.04em] max-sm:w-full">Collection</h1>
        <div className="min-w-0 max-w-[38.75rem] flex-auto max-sm:w-full">
          <ChampFiltre texte={filtres.texte} onTexte={filtres.definirTexte} />
        </div>
        <AjouterAutrement />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ChoixCategorie types={presentes} choisi={categorie} onChoisir={choisirCategorie} />
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full lg:ml-auto">
          <BarreVues
            filtre={filtre}
            onFiltre={choisirFiltre}
            comptes={!isLoading && !donnees.ownershipsFailed ? comptes : null}
            avecCompleter={avecCompleter}
          />
          {bascule}
          {/* Without a tag nor a series there is nothing to filter on: no button at all. */}
          {(filtres.tags.length > 0 || avecCompleter || filtres.nombreActifs > 0) && (
            <button type="button" onClick={filtres.ouvrir} aria-expanded={filtres.ouverts} aria-label="Filtres" title="Filtres" className={OUTIL}>
              <SlidersHorizontal size={18} aria-hidden="true" />
              {filtres.nombreActifs > 0 && (
                <span className="absolute -top-1 -right-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accentInk">
                  {filtres.nombreActifs}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={basculerChiffres}
            aria-expanded={chiffres}
            aria-label={chiffres ? 'Fermer les chiffres' : 'Les chiffres'}
            title={chiffres ? 'Fermer les chiffres' : 'Les chiffres'}
            className={OUTIL}
          >
            {chiffres ? <X size={18} /> : <BarChart3 size={18} />}
          </button>
          {/* Here and not only under Administration: this is where one sees that a category is missing. */}
          {compte?.admin === true && (
            <Link to="/types" state={{ retour: RETOUR_COLLECTION }} aria-label="Catégories" title="Catégories" className={OUTIL}>
              <Layers size={18} />
            </Link>
          )}
        </div>
      </div>

      {erreurs}
      {donnees.ownershipsFailed && !isLoading && <p className="text-textDim">Collection indisponible</p>}
      {chiffres && (
        <div className="max-w-3xl">
          <ChiffresCollection />
        </div>
      )}

      {!isLoading && !donnees.ownershipsFailed && objetsPossedes > 0 && (
        <div className="mt-1 -mb-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p className="flex flex-wrap items-center gap-x-5.5 gap-y-2">
            <span className="font-display text-[clamp(3.5rem,5.8vw,5.25rem)] leading-[0.8] font-bold tracking-[-0.06em] text-accentText tabular-nums"><NombreAnime valeur={objetsPossedes} arrivee dureeMs={700} /></span>{' '}
            <span className="font-semibold lg:text-[1.0625rem]">
              {objetsPossedes > 1 ? 'objets' : 'objet'} dans ta collection{' '}
              <span className="block text-sm font-normal text-textDim">
                {titresPossedes} {titresPossedes > 1 ? 'titres' : 'titre'}
              </span>
            </span>
          </p>
          {seule?.code === 'MANGA' && <RattrapageJaquettes key={seule.id} oeuvresPossedees={possedeesIci} mangaTypeId={seule.id} />}
          {(seule?.code === 'VIDEO_GAME' || seule?.code === 'BOARD_GAME') && (
            <RattrapageEditeurs key={seule.id} oeuvresPossedees={possedeesIci} entityTypeId={seule.id} />
          )}
        </div>
      )}
      {isLoading && <SqueletteGrille />}

      {!isLoading && donnees.listeChargee && affiches === 0 && (
        filtres.texte !== '' ? <RienPourCeTexte texte={filtres.texte} /> : (
          <EtatVide
            icone={
              filtres.nombreActifs > 0
                ? SlidersHorizontal
                : filtre === 'envies'
                  ? Heart
                  : filtre === 'suivies'
                    ? CalendarCheck
                    : Library
            }
            titre={vide}
            action={
              filtres.nombreActifs > 0 ? (
                <button type="button" onClick={filtres.reinitialiser} className="btn-secondaire">
                  Réinitialiser les filtres
                </button>
              ) : filtre === 'tout' ? (
                <Link to="/add" className="btn-primaire">
                  Ouvrir le Catalogue
                </Link>
              ) : undefined
            }
          />
        )
      )}

      <div ref={zone} data-affichage={preferences.affichage} className="flex flex-col">
        {enListe && !isLoading && affiches > 0 && (
          <LignesCollection oeuvres={triees} donnees={donnees} objetDe={objetDe} onOuvrir={ouvrir} />
        )}
        {enJaquettes && salles.map(({ entityType, objets }) => (
          <GrilleJaquettes key={entityType.id} entityType={entityType} objets={objets} onOuvrir={ouvrir} />
        ))}
        {!enListe && !enJaquettes && salles.map(({ entityType, objets }) => (
          <SalleCollection
            key={entityType.id}
            entityType={entityType}
            objets={objets}
            affichage={preferences.affichage}
            onOuvrir={ouvrir}
          />
        ))}
      </div>

      {filtres.texte !== '' && affiches > 0 && <ChercherAilleurs texte={filtres.texte} className="btn-plat min-h-11 self-start px-4.5" />}

      <CollectionFilters
        open={filtres.ouverts}
        onClose={filtres.fermer}
        status={filtres.status}
        onStatusChange={avecCompleter ? filtres.definirStatus : undefined}
        tags={filtres.tags}
        tagId={filtres.tagId}
        onTagChange={filtres.definirTag}
        onReset={filtres.reinitialiser}
      />
    </div>
  )
}
