import { useCallback, useMemo, useRef } from 'react'
import { BarChart3, CalendarCheck, Heart, Layers, Library, SlidersHorizontal, X } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { numeroDe } from '@/common/lib/attributsTome'
import { BarreCategories } from './BarreCategories'
import { CollectionFilters } from './CollectionFilters'
import { BarreVues } from './BarreVues'
import { ChampFiltre, RienPourCeTexte } from './ChampFiltre'
import { ChiffresCollection } from './ChiffresCollection'
import { AplatClassement, CategoriesClassement, ListesClassement } from './AfficheClassement'
import { ClassementCollection } from './ClassementCollection'
import { BasculeAffichage } from './BasculeAffichage'
import { deplacer, sortirLesDos } from './mouvement'
import { LignesCollection } from './LignesCollection'
import { SalleCollection } from './SalleCollection'
import {
  compterLesTitresParType,
  correspondAuFiltre,
  ordonnerLesTypes,
} from './shelfTiles'
import { couvertureDuMoment, indexerVenues, plusRecentes } from './venues'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { useObjetsCollection } from './useObjetsCollection'
import { useOuvrirOeuvre } from './useOuvrirOeuvre'
import {
  usePreferencesCollection,
  type AffichageCollection,
  type FiltreCollection,
} from '@/common/lib/preferencesCollection'

import { useAuth } from '@/common/hooks/useAuth'
import { useNow } from '@/common/hooks/useNow'
import { isoLocal } from '@/common/lib/releaseDate'
import { AplatChiffre, PageAffiche } from '@/common/components/PageAffiche'
import { EtatVide } from '@/common/components/EtatVide'
import { useDonneesCollection } from './useDonneesCollection'
import { useFiltresCollection } from './useFiltresCollection'
import { SqueletteRail } from '@/common/components/Squelette'

/**
 * What the subtitle counts, depending on what is being looked at. A count must
 * name the thing counted: under "Envies", "12 titres possédés" would be wrong.
 */
const LIBELLES_DECOMPTE: Record<FiltreCollection, (n: number) => string> = {
  tout: (n) => `titre${n > 1 ? 's' : ''}`,
  completer: (n) => `titre${n > 1 ? 's' : ''} à compléter`,
  suivies: (n) => `titre${n > 1 ? 's' : ''} suivi${n > 1 ? 's' : ''}`,
  envies: (n) => `titre${n > 1 ? 's' : ''} avec une envie en cours`,
}

/** A room shows what moved last, about one screen: everything is one click away, on its shelf page. */
const OEUVRES_PAR_SALLE = 10
const RETOUR_COLLECTION = { to: '/collection', libelle: 'Ma collection' }

/** An empty screen names what is empty; the button under it is the way out. */
function messageVide(filtre: FiltreCollection, filtresActifs: boolean): string {
  if (filtresActifs) return 'Rien ne correspond à ces filtres.'
  if (filtre === 'completer') return 'Rien à compléter.'
  if (filtre === 'suivies') return 'Aucune œuvre suivie.'
  if (filtre === 'envies') return 'Aucune envie en cours.'
  return "Rien ici pour l'instant."
}

/**
 * My collection: one room per category, showing the ten works that moved last
 * (batch 206). "Tout voir" opens its shelf page, in the same style, with everything
 * and the tools of the category.
 *
 * <h2>The core screen (batch 136)</h2>
 * This page works for any collection: nothing that it shows assumes a
 * universe. The order of the rooms comes from the data (see ordonnerLesTypes),
 * and the page adapts to what the account owns: one category, no room name and
 * no category bar; no series, no "À compléter".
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
  const { entities: allEntities, entityTypes, ownerships, wishlist } = donnees
  const { etats, manquants, objetDe, contient } = useObjetsCollection(donnees, preferences.filtre)
  const venues = useMemo(() => indexerVenues(ownerships, wishlist.entries), [ownerships, wishlist.entries])
  // The collection wears the cover of the work that moved last (lot 210).
  usePleinCadre(useMemo(() => couvertureDuMoment(allEntities, venues), [allEntities, venues]))

  /** The works that THIS filter keeps. The tag applies to all: it is set on the
   *  work, owned or not. */
  const retenuesPour = useCallback(
    (filtre: FiltreCollection) =>
      allEntities.filter((e) => {
        const etat = etats.get(e.id)
        if (!etat || !correspondAuFiltre(etat, filtre, (manquants.get(e.id) ?? 0) > 0)) return false
        return filtres.porteLeTag(e) && contient(e, filtres.texte)
      }),
    [allEntities, etats, manquants, filtres, contient],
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
    () => allEntities.some((e) => e.variants.some((v) => numeroDe(v) !== null) && etats.get(e.id)?.possede),
    [allEntities, etats],
  )
  const filtre: FiltreCollection = preferences.filtre === 'completer' && !avecCompleter ? 'tout' : preferences.filtre

  const triees = useMemo(() => retenuesPour(filtre), [retenuesPour, filtre])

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
  const unSeulType = titresParType.size <= 1
  const enListe = preferences.affichage === 'lignes'

  const salles = useMemo(
    () =>
      ordonnerLesTypes(entityTypes, titresParType)
        .map((entityType) => {
          const duType = triees.filter((e) => e.entityTypeId === entityType.id)
          return {
            entityType,
            nombre: duType.length,
            objets: plusRecentes(duType, venues, OEUVRES_PAR_SALLE).map(objetDe),
          }
        })
        .filter((salle) => salle.nombre > 0),
    [entityTypes, titresParType, triees, venues, objetDe],
  )

  const now = useNow()
  const addedThisMonthCount = useMemo(() => {
    const currentMonth = isoLocal(now).slice(0, 7) // "YYYY-MM"
    return ownerships.filter((o) => o.status === 'OWNED' && o.acquiredAt.startsWith(currentMonth)).length
  }, [ownerships, now])

  /**
   * True only when EVERYTHING that a number depends on has arrived.
   *
   * A count is computed on `data ?? []`: as long as one single one of these
   * queries has not answered, it is zero - and the screen then announces an
   * empty collection to someone who has one (observed by freezing the API).
   */
  const isLoading = donnees.chargement
  const affiches = triees.length
  const possedesAffiches = useMemo(() => triees.filter((e) => etats.get(e.id)?.possede).length, [triees, etats])
  // The figure of the page: the copies the collector holds, whatever the view.
  const objetsPossedes = useMemo(() => ownerships.filter((o) => o.status === 'OWNED').length, [ownerships])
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
        apres.delete('categorie')
        return apres
      })
    if (suivant === preferences.affichage) return
    deplacer(zone.current, () => preferences.definir({ affichage: suivant }), sortirLesDos)
  }

  return (
    <>
    <PageAffiche
      affiche={
        <>
        {/* The figure of the page (lot 226): how many things the collection holds, in its
            one flat block; what the current view counts follows, under it. */}
        {classement ? <AplatClassement /> : (
        <AplatChiffre
          titre="Ma collection"
          action={
            <div className="flex">
            {/* Here and not only under Administration: a category is one room of this
                screen, so this is where one sees that one is missing. */}
            {compte?.admin === true && (
              <Link
                to="/types"
                state={{ retour: RETOUR_COLLECTION }}
                aria-label="Catégories"
                title="Catégories"
                className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/10"
              >
                <Layers size={20} />
              </Link>
            )}
            <button
              type="button"
              onClick={basculerChiffres}
              aria-expanded={chiffres}
              aria-label={chiffres ? 'Fermer les chiffres' : 'Les chiffres'}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/10"
            >
              {chiffres ? <X size={20} /> : <BarChart3 size={20} />}
            </button>
            </div>
          }
          chiffre={isLoading ? '…' : donnees.ownershipsFailed ? '–' : objetsPossedes}
          legende={
            isLoading ? 'Chargement...' : donnees.ownershipsFailed ? 'Collection indisponible' : objetsPossedes === 0 ? 'Aucun objet dans ta collection' : `${objetsPossedes > 1 ? 'objets' : 'objet'} dans ta collection`
          }
        >
          <p className="text-secondaire font-medium opacity-80">
            {!isLoading && !donnees.ownershipsFailed ? (
              <>
                {filtre === 'tout' && possedesAffiches < affiches ? (
                  // "Tout" also shows the works only wished or followed: they are not counted as titles of the collection.
                  <>
                    {possedesAffiches} {LIBELLES_DECOMPTE.tout(possedesAffiches)} · {affiches - possedesAffiches} pas encore à toi
                  </>
                ) : (
                  <>
                    {affiches} {LIBELLES_DECOMPTE[filtre](affiches)}
                  </>
                )}
                {filtre !== 'envies' &&
                  addedThisMonthCount > 0 &&
                  ` · ${addedThisMonthCount} ajout${addedThisMonthCount > 1 ? 's' : ''} ce mois`}
              </>
            ) : (
              // Takes the same line so that nothing jumps when the real
              // count arrives.
              ' '
            )}
          </p>
        </AplatChiffre>
        )}

        {classement && <CategoriesClassement />}
        {classement && <ListesClassement className="hidden lg:flex" />}
        {!classement && chiffres && <ChiffresCollection />}
        {/* The index scrolls to the rooms: the list view has none. */}
        {!classement && !chiffres && !enListe && !unSeulType && salles.length > 1 && (
          <div className="hidden lg:block">
            <BarreCategories colonne salles={salles.map((s) => ({ entityType: s.entityType, nombre: s.nombre }))} />
          </div>
        )}

        <div className="@container flex flex-wrap items-center gap-2">
          {/* What is owned is ranked: the filters of the shelves say nothing there. */}
          {!classement && (
            <BarreVues
              filtre={filtre}
              onFiltre={choisirFiltre}
              comptes={!isLoading && !donnees.ownershipsFailed ? comptes : null}
              avecCompleter={avecCompleter}
              pleineLargeur
            />
          )}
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
          {/* Without any tag there is nothing to filter on: no button at all. */}
          {!classement && filtres.tags.length > 0 && (
            <button
              type="button"
              onClick={filtres.ouvrir}
              aria-expanded={filtres.ouverts}
              title="Filtres"
              // In a narrow row (a phone, the 400 px column of the desktop) the word hides, still read aloud:
              // with it, the "…" fell alone on the next row.
              className={`flex min-h-11 items-center gap-2 relative rounded-full border px-3 text-sm font-semibold transition-colors @sm:px-3.5 ${
                filtres.nombreActifs > 0
                  ? 'border-transparent bg-accentTint text-accentText'
                  : 'border-line bg-surface text-textPrimary shadow-token-sm hover:bg-rowHover'
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className="@max-md:sr-only">Filtres</span>
              {filtres.nombreActifs > 0 && (
                <span className="flex h-[19px] min-w-[19px] @max-md:absolute @max-md:-top-1 @max-md:-right-1 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accentInk">
                  {filtres.nombreActifs}
                </span>
              )}
            </button>
          )}
        </div>
        </>
      }
    >
      <div className="flex flex-col gap-1">
      {donnees.erreurs.map((message) => (
        <ErrorBanner key={message} message={message} />
      ))}

      {!classement && titresParType.size > 0 && <ChampFiltre texte={filtres.texte} onTexte={filtres.definirTexte} />}

      {!classement && isLoading && (
        <div className="mt-6 flex flex-col gap-2">
          <SqueletteRail />
          <SqueletteRail tuiles={3} />
        </div>
      )}

      {!classement && !isLoading && donnees.listeChargee && affiches === 0 && (
        <div className="mt-6">
          {filtres.texte !== '' ? <RienPourCeTexte texte={filtres.texte} /> : (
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
          )}
        </div>
      )}

      {classement && <ClassementCollection />}
      {classement && <ListesClassement className="mt-8 flex lg:hidden" />}

      {/* On a phone the poster has no room for the index: the rooms keep their sticky bar. */}
      {!classement && !enListe && !unSeulType && salles.length > 1 && (
        <div className="lg:hidden">
          <BarreCategories salles={salles.map((s) => ({ entityType: s.entityType, nombre: s.nombre }))} />
        </div>
      )}

      <div ref={zone} data-affichage={preferences.affichage} className="mt-3 flex flex-col">
        {!classement && enListe && !isLoading && affiches > 0 && (
          <LignesCollection oeuvres={triees} donnees={donnees} objetDe={objetDe} onOuvrir={ouvrir} />
        )}
        {!classement && !enListe && salles.map(({ entityType, objets, nombre }) => (
          <SalleCollection
            key={entityType.id}
            entityType={entityType}
            objets={objets}
            affichage={preferences.affichage}
            nommee={!unSeulType}
            lienRayon={nombre}
            texte={filtres.texte}
            onOuvrir={ouvrir}
          />
        ))}
      </div>
      </div>
    </PageAffiche>

      <CollectionFilters
        open={filtres.ouverts}
        onClose={filtres.fermer}
        status={filtres.status}
        tags={filtres.tags}
        tagId={filtres.tagId}
        onTagChange={filtres.definirTag}
        onReset={filtres.reinitialiser}
      />

    </>
  )
}
