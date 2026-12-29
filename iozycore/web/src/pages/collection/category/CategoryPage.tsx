import { useCallback, useMemo, useRef } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { CalendarCheck, Heart, Layers, SlidersHorizontal } from 'lucide-react'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { numeroDe } from '@/common/lib/attributsTome'
import { EtatVide } from '@/common/components/EtatVide'
import { LienRetour } from '@/common/components/LienRetour'
import { SqueletteGrille } from '@/common/components/Squelette'
import { GrandTitre } from '@/common/components/GrandTitre'
import {
  usePreferencesCollection,
  type AffichageCollection,
  type FiltreCollection,
} from '@/common/lib/preferencesCollection'
import { BarreVues } from '@/pages/collection/BarreVues'
import { ChampFiltre, RienPourCeTexte } from '@/pages/collection/ChampFiltre'
import { GrilleJaquettes } from '@/pages/collection/GrilleJaquettes'
import { LignesCollection } from '@/pages/collection/LignesCollection'
import { BasculeAffichage } from '@/pages/collection/BasculeAffichage'
import { CollectionFilters } from '@/pages/collection/CollectionFilters'
import { deplacer, sortirLesDos } from '@/pages/collection/mouvement'
import { SalleCollection } from '@/pages/collection/SalleCollection'
import { correspondAuFiltre, matchesCompletionFilter } from '@/pages/collection/shelfTiles'
import { useDonneesCollection } from '@/pages/collection/useDonneesCollection'
import { useFiltresCollection } from '@/pages/collection/useFiltresCollection'
import { useObjetsCollection } from '@/pages/collection/useObjetsCollection'
import { useOuvrirOeuvre } from '@/pages/collection/useOuvrirOeuvre'
import { RattrapageEditeurs } from './RattrapageEditeurs'
import { RattrapageJaquettes } from './RattrapageJaquettes'

/**
 * The shelf page of a category: the same room as on My collection, with
 * everything in it. A room there only shows what moved last (batch 206); this is
 * where the rest is, and the tools of the category.
 *
 * <h2>Two settings, two scopes</h2>
 * The STATE filter (Complètes/Incomplètes) belongs to this page: filtering
 * "Incomplètes" here must not affect the other rooms when going back. The
 * Tout/À compléter/Suivies/Envies filter and the view are the SHARED preferences of
 * My collection: arriving here from "Envies" and landing on the owned items would
 * be a break, not a local filter.
 */
export function CategoryPage() {
  const { entityTypeId } = useParams<{ entityTypeId: string }>()
  const filtres = useFiltresCollection()
  const preferences = usePreferencesCollection()
  const donnees = useDonneesCollection()
  const zone = useRef<HTMLDivElement>(null)

  const entityType = donnees.entityTypes.find((t) => t.id === entityTypeId)
  const { entities: allEntities, progression } = donnees

  const duType = useMemo(() => allEntities.filter((e) => e.entityTypeId === entityTypeId), [allEntities, entityTypeId])

  // "À compléter" is remembered from another category: with no volumes here, it is not offered.
  const avecCompleter = duType.some((e) => e.variants.some((v) => numeroDe(v) !== null))
  const filtre: FiltreCollection = preferences.filtre === 'completer' && !avecCompleter ? 'tout' : preferences.filtre
  const { etats, manquants, objetDe, contient } = useObjetsCollection(donnees, filtre)

  const retenuesPour = useCallback(
    (choisi: FiltreCollection) =>
      duType.filter((e) => {
        const etat = etats.get(e.id)
        if (!etat || !correspondAuFiltre(etat, choisi, (manquants.get(e.id) ?? 0) > 0)) return false
        if (!filtres.porteLeTag(e) || !contient(e, filtres.texte)) return false
        return !etat.possede || matchesCompletionFilter(e, filtres.status, progression)
      }),
    [duType, etats, manquants, filtres, progression, contient],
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

  // Everything, by title; "À compléter" starts with the shortest list.
  const retenues = useMemo(() => {
    const parTitre = [...retenuesPour(filtre)].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    if (filtre === 'completer') {
      parTitre.sort((a, b) => (manquants.get(a.id) ?? 0) - (manquants.get(b.id) ?? 0))
    }
    return parTitre
  }, [retenuesPour, filtre, manquants])
  const objets = useMemo(() => retenues.map(objetDe), [retenues, objetDe])

  const possedees = useMemo(() => duType.filter((e) => etats.get(e.id)?.possede), [duType, etats])

  // No number until everything has arrived, otherwise the page announces an
  // empty category that is not empty - the rule lives in useDonneesCollection.
  const isLoading = donnees.chargement

  const { search } = useLocation()
  const retour = useMemo(
    () => ({ to: `/collection/${entityTypeId}${search}`, libelle: entityType?.label ?? 'Collection' }),
    [entityTypeId, entityType?.label, search],
  )
  const ouvrir = useOuvrirOeuvre({ entities: allEntities, retour, zone, pret: !isLoading && objets.length > 0 })

  const choisirFiltre = (suivant: FiltreCollection) =>
    deplacer(zone.current, () => preferences.definir({ filtre: suivant }))
  const choisirAffichage = (suivant: AffichageCollection) => {
    if (suivant === preferences.affichage) return
    deplacer(zone.current, () => preferences.definir({ affichage: suivant }), sortirLesDos)
  }

  return (
    <div className="flex flex-col gap-4">
      {/* The common back link: 44 px high, the destination named by whoever opened
          the screen (see lib/retour), otherwise the natural parent. */}
      <LienRetour parDefaut={{ to: '/collection', libelle: 'Collection' }} />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <GrandTitre
          titre={entityType?.label ?? '…'}
          sousTitre={isLoading ? 'Chargement…' : donnees.ownershipsFailed ? 'Collection indisponible' : `${objets.length} ${objets.length > 1 ? 'titres' : 'titre'}`}
        />

        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <BarreVues
            filtre={filtre}
            onFiltre={choisirFiltre}
            comptes={!isLoading && !donnees.ownershipsFailed ? comptes : null}
            avecCompleter={avecCompleter}
          />
          <BasculeAffichage affichage={preferences.affichage} onChoisir={choisirAffichage} />
          <button
            type="button"
            onClick={filtres.ouvrir}
            aria-expanded={filtres.ouverts}
            className={`flex w-fit min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
              filtres.nombreActifs > 0
                ? 'border-transparent bg-accentTint text-accentText'
                : 'border-line bg-surface text-textPrimary shadow-token-sm hover:bg-rowHover'
            }`}
          >
            <SlidersHorizontal size={15} />
            Filtres
            {filtres.nombreActifs > 0 && (
              <span className="flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accentInk">
                {filtres.nombreActifs}
              </span>
            )}
          </button>
        </div>
      </div>

      {!isLoading && duType.some((e) => etats.has(e.id)) && (
        <ChampFiltre texte={filtres.texte} onTexte={filtres.definirTexte} />
      )}

      {entityType && !isLoading && (
        <div className="flex flex-wrap items-start gap-2 empty:hidden">
          {entityType.code === 'MANGA' && (
            <RattrapageJaquettes oeuvresPossedees={possedees} mangaTypeId={entityType.id} />
          )}
          {(entityType.code === 'VIDEO_GAME' || entityType.code === 'BOARD_GAME') && possedees.length > 0 && (
            <RattrapageEditeurs oeuvresPossedees={possedees} entityTypeId={entityType.id} />
          )}
        </div>
      )}

      {donnees.erreurs.map((message) => (
        <ErrorBanner key={message} message={message} />
      ))}
      {isLoading && <SqueletteGrille />}

      {!isLoading && donnees.listeChargee && objets.length === 0 && filtres.texte !== '' && <RienPourCeTexte texte={filtres.texte} />}
      {!isLoading && donnees.listeChargee && objets.length === 0 && filtres.texte === '' && (
        <EtatVide
          icone={filtre === 'envies' ? Heart : filtre === 'suivies' ? CalendarCheck : Layers}
          titre={
            filtre === 'envies'
              ? 'Aucune envie en cours dans cette catégorie.'
              : filtre === 'suivies'
                ? 'Aucune œuvre suivie dans cette catégorie.'
                : 'Rien ne correspond à ces filtres.'
          }
          action={
            filtres.nombreActifs > 0 ? (
              <button type="button" onClick={filtres.reinitialiser} className="btn-secondaire">
                Réinitialiser les filtres
              </button>
            ) : undefined
          }
        />
      )}

      <div ref={zone} data-affichage={preferences.affichage} className="flex flex-col">
        {entityType && objets.length > 0 && preferences.affichage === 'lignes' && (
          <LignesCollection
            oeuvres={retenues}
            donnees={{ ...donnees, entityTypes: [entityType] }}
            objetDe={objetDe}
            onOuvrir={ouvrir}
          />
        )}
        {entityType && objets.length > 0 && preferences.affichage === 'jaquettes' && (
          <GrilleJaquettes entityType={entityType} objets={objets} nommee={false} onOuvrir={ouvrir} />
        )}
        {entityType && objets.length > 0 && (preferences.affichage === 'etageres' || preferences.affichage === 'compact') && (
          <SalleCollection
            entityType={entityType}
            objets={objets}
            affichage={preferences.affichage}
            nommee={false}
            onOuvrir={ouvrir}
          />
        )}
      </div>

      <CollectionFilters
        open={filtres.ouverts}
        onClose={filtres.fermer}
        status={filtres.status}
        onStatusChange={filtres.definirStatus}
        tags={filtres.tags}
        tagId={filtres.tagId}
        onTagChange={filtres.definirTag}
        onReset={filtres.reinitialiser}
      />
    </div>
  )
}
