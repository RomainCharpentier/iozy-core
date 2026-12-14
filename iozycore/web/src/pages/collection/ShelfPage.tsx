import { useCallback, useMemo, useRef, useState } from 'react'
import { BarChart3, CalendarCheck, Heart, Layers, Library, ListOrdered, MoreHorizontal, SlidersHorizontal, X } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { BarreCategories } from './BarreCategories'
import { CollectionFilters } from './CollectionFilters'
import { BarreVues } from './BarreVues'
import { ChiffresCollection } from './ChiffresCollection'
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

import { useModalA11y } from '@/common/hooks/useModalA11y'
import { useAuth } from '@/common/hooks/useAuth'
import { useNow } from '@/common/hooks/useNow'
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
  const navigate = useNavigate()
  const { compte } = useAuth()
  const filtres = useFiltresCollection()
  const preferences = usePreferencesCollection()
  const [hubMenuOpen, setHubMenuOpen] = useState(false)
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
  // Escape + focus trap + focus returned to the trigger - see
  // useModalA11y (Batch 9).
  const hubMenuRef = useModalA11y<HTMLDivElement>(hubMenuOpen, () => setHubMenuOpen(false))
  const zone = useRef<HTMLDivElement>(null)

  const donnees = useDonneesCollection()
  const { entities: allEntities, entityTypes, ownerships, wishlist } = donnees
  const { etats, manquants, objetDe } = useObjetsCollection(donnees, preferences.filtre)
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
        return filtres.porteLeTag(e)
      }),
    [allEntities, etats, manquants, filtres],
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
    () => allEntities.some((e) => e.variants.length > 0 && etats.get(e.id)?.possede),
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
    const currentMonth = now.toISOString().slice(0, 7) // "YYYY-MM"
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
    retour: RETOUR_COLLECTION,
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
        <AplatChiffre
          titre="Ma collection"
          action={
            <button
              type="button"
              onClick={basculerChiffres}
              aria-expanded={chiffres}
              aria-label={chiffres ? 'Fermer les chiffres' : 'Les chiffres'}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/10"
            >
              {chiffres ? <X size={20} /> : <BarChart3 size={20} />}
            </button>
          }
          chiffre={isLoading ? '…' : objetsPossedes}
          legende={
            isLoading ? 'Chargement...' : objetsPossedes === 0 ? 'Aucun objet dans ta collection' : `${objetsPossedes > 1 ? 'objets' : 'objet'} dans ta collection`
          }
        >
          <p className="text-secondaire font-medium opacity-80">
            {!isLoading ? (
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

        {chiffres && <ChiffresCollection />}
        {!chiffres && !unSeulType && salles.length > 1 && (
          <div className="hidden lg:block">
            <BarreCategories colonne salles={salles.map((s) => ({ entityType: s.entityType, nombre: s.nombre }))} />
          </div>
        )}

        <div className="@container flex flex-wrap items-center gap-2">
          <BarreVues
            filtre={filtre}
            onFiltre={choisirFiltre}
            comptes={!isLoading ? comptes : null}
            avecCompleter={avecCompleter}
            pleineLargeur
          />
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
          {filtres.tags.length > 0 && (
            <button
              type="button"
              onClick={filtres.ouvrir}
              aria-expanded={filtres.ouverts}
              title="Filtres"
              // In a narrow row (a phone, the 400 px column of the desktop) the word hides, still read aloud:
              // with it, the "…" fell alone on the next row.
              className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors @sm:px-3.5 ${
                filtres.nombreActifs > 0
                  ? 'border-transparent bg-accentTint text-accentText'
                  : 'border-line bg-surface text-textPrimary shadow-token-sm hover:bg-rowHover'
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className="@max-md:sr-only">Filtres</span>
              {filtres.nombreActifs > 0 && (
                <span className="flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accentInk">
                  {filtres.nombreActifs}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setHubMenuOpen(true)}
            title="Plus d'outils"
            // aria-label in addition to title: a button that only has an icon otherwise
            // takes its accessible name from the title alone, never announced on touch.
            aria-label="Plus d'outils"
            aria-expanded={hubMenuOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-textPrimary shadow-token-sm transition-colors hover:bg-rowHover"
          >
            <MoreHorizontal size={16} />
          </button>
        </div>
        </>
      }
    >
      <div className="flex flex-col gap-1">
      {donnees.erreurs.map((message) => (
        <ErrorBanner key={message} message={message} />
      ))}

      {isLoading && (
        <div className="mt-6 flex flex-col gap-2">
          <SqueletteRail />
          <SqueletteRail tuiles={3} />
        </div>
      )}

      {!isLoading && donnees.listeChargee && affiches === 0 && (
        <div className="mt-6">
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
        </div>
      )}

      {/* On a phone the poster has no room for the index: the rooms keep their sticky bar. */}
      {classement && <ClassementCollection categories={salles.map((salle) => salle.entityType)} />}

      {!classement && !unSeulType && salles.length > 1 && (
        <div className="lg:hidden">
          <BarreCategories salles={salles.map((s) => ({ entityType: s.entityType, nombre: s.nombre }))} />
        </div>
      )}

      <div ref={zone} data-affichage={preferences.affichage} className={`mt-3 flex flex-col ${classement ? 'hidden' : ''}`}>
        {preferences.affichage === 'lignes' && <LignesCollection />}
        {preferences.affichage !== 'lignes' && salles.map(({ entityType, objets, nombre }) => (
          <SalleCollection
            key={entityType.id}
            entityType={entityType}
            objets={objets}
            affichage={preferences.affichage}
            nommee={!unSeulType}
            lienRayon={nombre}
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

      {hubMenuOpen && (
        <>
          <div className="voile-entree fixed inset-0 z-40 bg-black/40 md:bg-transparent" onClick={() => setHubMenuOpen(false)} />
          <div
            ref={hubMenuRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hub-menu-title"
            className="feuille-entree fixed inset-x-0 bottom-0 z-50 rounded-t-2xl bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-token-elevated md:inset-x-auto md:top-32 md:left-[max(12px,calc((100%-min(100%-48px,1600px))/2))] md:bottom-auto md:w-[280px] md:rounded-2xl md:border md:border-surface2 md:p-2"
          >
            <div className="flex items-center justify-between gap-2 px-2 py-2">
              <span id="hub-menu-title" className="font-display text-sm font-semibold text-textPrimary">
                Outils de ma collection
              </span>
              <button
                type="button"
                onClick={() => setHubMenuOpen(false)}
                aria-label="Fermer"
                className="flex h-11 w-11 items-center justify-center rounded-full text-textDim hover:bg-rowHover"
              >
                <X size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setHubMenuOpen(false)
                navigate('/tier-lists', { state: { retour: RETOUR_COLLECTION } })
              }}
              className="flex min-h-[50px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-textPrimary transition-colors hover:bg-rowHover"
            >
              <ListOrdered size={17} />
              Tier Lists
            </button>
            {/* Categories are set by an administrator only (shared catalog). */}
            {compte?.admin === true && (
              <>
              {/* "Catégories de collection" here rather than only under
                  Administration: a category STRUCTURES this
                  screen (one rail per type), so this is where one realizes
                  that one is missing - reported by the user, "pas logique de
                  passer par le profil". The screen stays reachable from
                  Administration: this is not a move but a second
                  path, shorter, placed where the need is born. */}
              <button
                type="button"
                onClick={() => {
                  setHubMenuOpen(false)
                  // The origin travels with the navigation: without it, the back link
                  // of this screen would offer Administration, its natural
                  // parent - a detour, for someone who comes from here.
                  navigate('/types', { state: { retour: RETOUR_COLLECTION } })
                }}
                className="flex min-h-[50px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-textPrimary transition-colors hover:bg-rowHover"
              >
                <Layers size={17} />
                Catégories de collection
                <span className="ml-auto text-xs font-normal text-textDim">{entityTypes.length}</span>
              </button>
              </>
            )}
          </div>
        </>
      )}
    </>
  )
}
