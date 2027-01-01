import { ResumeOeuvre } from './ResumeOeuvre'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { getEntity, mergeEntityAttributes, mergeVariantAttributes, quickAdd, renameEntity } from '@/common/api/entities'
import { deleteOwnership, listOwnerships, reinstateOwnership } from '@/common/api/ownerships'
import { detailsOeuvre, rechercherOeuvrePossedee, searchVolumes } from '@/common/api/metadata'
import { findBestCoverMatch, rattraperJaquettes, variantsMissingCover } from '@/common/lib/backfillCovers'
import { listExperiences } from '@/common/api/experiences'
import { listTags } from '@/common/api/tags'
import { relationshipsFrom, relationshipsTo } from '@/common/api/relationships'
import { listEntityTypes } from '@/common/api/entityTypes'
import { getEntityProgress, getUnitPrices } from '@/common/api/insights'
import { findEdition, recalculateNewPrices } from '@/common/api/purchaseAnalysis'
import type { RecalculatedPricesDto } from '@/common/types/purchaseAnalysis'
import { followEdition, listFollowedEdition, unfollowEdition } from '@/common/api/followedEdition'
import { isSeriesOngoing, libelleStatutSerie, statutAffiche } from '@/common/lib/seriesInfo'
import { queryKeys } from '@/common/lib/queryKeys'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { Chip } from '@/common/components/Chip'
import { ErrorBanner } from '@/common/components/ErrorBanner'
import { annulationAcquisition } from '@/common/hooks/useJeLAi'
import { useErreurDuGeste } from '@/common/hooks/useErreurDuGeste'
import { useWishlist } from '@/common/hooks/useWishlist'
import { useOeuvresSuivies } from '@/common/hooks/useOeuvresSuivies'
import { useFavoris } from '@/common/hooks/useFavoris'
import { COVER_IMAGE_ATTRIBUTE_KEY, coverImageUrlFrom } from '@/common/lib/coverImage'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { libelleExperienceType, libelleSectionExperiences, myReviewOf } from '@/common/lib/experiences'
import { buildTiles } from './tomeTiles'
import { variantLabel } from '@/common/lib/attributsTome'
import type { OwnershipResponse, VariantDto } from '@/common/types/api'
import { avecDetails, identifiantsSource } from '@/common/lib/sourceDetails'
import { attributsARecharger, candidatCorrespondant } from './rechargerSource'
import { usePropositionTomes } from './usePropositionTomes'
import { useTeinteJaquette } from '@/common/lib/teinte/useTeinteJaquette'
import { usePleinCadre } from '@/common/components/pleinCadre/usePleinCadre'
import { CartesEditions, type EditionAffichee } from './CartesEditions'
import { GrilleTomes, type FiltreTomes } from './GrilleTomes'
import { ChampInspecteur, ColonneSource, InspecteurFiche, RangeeDateDeSortie, RangeeInspecteur, ReleveInspecteur } from './InspecteurFiche'
import { CLES_SOURCE, libelleDe, useBrouillonInspecteur } from './useBrouillonInspecteur'
import { AideFlottante } from './AideFlottante'
import { ReponseAssistant, ReponseCatalogue, type QuestionAssistant } from './AssistantSection'
import { useAuth } from '@/common/hooks/useAuth'
import { AddVolumeSection } from './AddVolumeSection'
import { TierSummarySection } from './TierSummarySection'
import { TagsSection } from './TagsSection'
import { ExperiencesSection } from './ExperiencesSection'
import { RelationshipsSection } from './RelationshipsSection'
import { DeleteEntitySection } from './DeleteEntitySection'
import { Carte } from '@/common/components/Carte'
import { retourDepuis } from '@/common/lib/retour'
import { useToast } from '@/common/lib/toast'
import { ArrowLeft, CircleHelp, Euro, Heart, MoreHorizontal, Pencil, RefreshCw, Star, Tag, Trash2 } from 'lucide-react'
import {
  invalidateAfterCollectorStatus,
  invalidateAfterFollowedEdition,
  invalidateAfterWorkLooks,
  invaliderApresPossession,
  invaliderApresPrixRecalcule,
} from '@/common/lib/invalidations'
import { SqueletteFiche } from '@/common/components/Squelette'
import { consolesDeLOeuvre } from '@/common/lib/consoles'
import { declaredAspectClassName } from '@/common/lib/entityTypeVisuals'
import { otherThan } from '@/common/lib/formats'
import { naviguerAvecVol } from '@/common/lib/volJaquette'
import { FaitsFiche } from './FaitsFiche'
import { BasFiche } from './BasFiche'
import { MonAvis } from './MonAvis'
import { NotesFiche } from './NotesFiche'
import { animerEntreeFiche } from './entreeFiche'
import { plageDeTomes } from './etages'
import { RELEASE_DATE_ATTRIBUTE_KEY } from '@/common/lib/releaseDate'
import type { CollectorStatus, QuickAddResponse, WorkElementDto } from '@/common/types/api'
import { fetchRemark, fetchWork, listExclusions, ownWorkElement, setCollectorStatus } from '@/common/api/works'
import { setEditionTotal } from '@/common/api/editionTotal'
import { WorkBoard } from './WorkBoard'
import { TotalOeuvre, WorkCount } from './WorkCount'
import { RelatedWorks } from './RelatedWorks'
import { LikedWith } from './LikedWith'
import { ChecklistSection } from './ChecklistSection'
import { LinkToSource } from './LinkToSource'
import { VoletFiche } from './VoletFiche'
import { AjoutDirect } from './AjoutDirect'
import {
  CLE_OEUVRE_ENTIERE,
  copiesARetirer,
  editionOnDisplay,
  questionUtile,
  gesteJeLAi,
  asNumbers,
  layoutOf,
  sourceIdOf,
  provenanceDuTotal,
} from './elementsOeuvre'
import { faitsDeLOeuvre, partieDuJeu, type Fait } from './faitsDeLOeuvre'
import { faitsDeValeur } from './valeurFiche'
import { ContenuTome } from './ContenuTome'
import { PopupTome } from './PopupTome'
import { ConsoleExemplaire } from './ConsoleExemplaire'

/**
 * The single entity page, for every category (lot 213, mock-up "A · plein cadre").
 *
 * <h2>What I have, what I miss</h2>
 * The page reads the work from the works read model (GET /works/{id}): one large
 * cover, and beside it the title, the count, what can be done and every element
 * (see WorkBoard): volumes, expansions of a box, variants of a custom type. A work
 * that is a single object has no grid. The shape of an element is the one its type
 * declares; a custom type left as created shows its whole cover.
 *
 * <h2>The collector's word</h2>
 * En cours, en pause, plus suivie: chosen in the side panel. The gaps are still
 * drawn but no longer count. A total nobody knows says "total inconnu", and can be
 * typed in place when the work is counted in editions.
 *
 * <h2>The rest lives in the side panel</h2>
 * Notes, tags, rankings, readings, editions, the inspector and its single
 * "Éditer", relationships, reload, rename and delete moved to the "Notes,
 * tags et outils" panel - none was dropped, and none was rewritten: they
 * change where they appear, not how they behave.
 *
 * <h2>Displaying an edition is not following it</h2>
 * The DISPLAYED edition is a screen state (the shelf of the panel), the
 * FOLLOWED edition is persisted data: it decides which edition the work is
 * counted in, on this page and everywhere else.
 */
/** A tool of the top line. */
const OUTIL =
  'inline-flex h-[46px] items-center justify-center gap-2 rounded-full bg-textPrimary/11 text-[0.9375rem] font-semibold whitespace-nowrap text-textPrimary transition hover:bg-textPrimary/20 disabled:opacity-50'
/** Default values with a STABLE identity: passed to the inspector draft
 *  while the work is not loaded, a fresh `{}` or `[]` at
 *  each render would restart its reset effect in a loop. */
const AUCUN: string[] = []
/** The internals that a manga can fill in even when absent (see useBrouillonInspecteur). */
const CLES_SOURCE_MANGA = CLES_SOURCE.map((c) => c.cle)

export function EntityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const entityId = id!
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // Where the user comes from, when the previous screen took the trouble to say so (see
  // retourFiche). Absent on a reloaded detail page or one received by link: the
  // shortcut then disappears, the page stays whole.
  const { state: cameFrom } = useLocation()
  const retour = retourDepuis(cameFrom)
  const refJaquette = useRef<HTMLElement>(null)
  const wishlist = useWishlist()
  const suivis = useOeuvresSuivies()

  const [modeEdition, setModeEdition] = useState(false)
  /** "Terminer" was requested while the inspector draft has
   *  changed: leaving waits for the user to save or discard. */
  const [sortieDemandee, setSortieDemandee] = useState(false)
  // A visit changes nothing: the edit entry points are not
  // disabled, they do not exist. All are optional by construction, and
  // not passing them is enough to remove them - "Éditer" takes with it
  // all the catalog sections, which live behind `modeEdition`.
  //
  // The finer gestures (checking a volume, following an edition) stay in place
  // and run into the refusal of the server, explained in one sentence by
  // lib/useRefusDeVisite: hiding them one by one in about forty
  // places amounted to betting that none would be forgotten.
  const { estInvite, compte } = useAuth()
  const favoris = useFavoris({ enabled: !estInvite })
  const toast = useToast()
  const { erreur: erreurDuGeste, suivi: suiviDuGeste } = useErreurDuGeste()
  const [filtre, setFiltre] = useState<FiltreTomes>('tous')
  const [question, setQuestion] = useState<QuestionAssistant | null>(null)
  const [ajoutTomeOuvert, setAjoutTomeOuvert] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState('')
  const [editingCover, setEditingCover] = useState(false)
  const [coverUrlInput, setCoverUrlInput] = useState('')
  const [voletOuvert, setVoletOuvert] = useState(false)
  const refBoutonVolet = useRef<HTMLButtonElement>(null)
  /** "Retirer de ma collection" was clicked once: the second click removes. */
  const [retraitArme, setRetraitArme] = useState(false)
  const fermerVolet = useCallback(() => {
    setVoletOuvert(false)
    setRetraitArme(false)
  }, [])
  // The page of one volume (owner, 2026-12-10): a popup beside the volume, with
  // its own address, so the back button closes it and a link opens it.
  const [parametres, setParametres] = useSearchParams()
  const tomeOuvert = Number(parametres.get('tome')) || null
  const ouvrirTome = (numero: number) => {
    setParametres((p) => {
      p.set('tome', String(numero))
      return p
    })
  }
  const fermerTome = useCallback(
    () =>
      setParametres(
        (p) => {
          p.delete('tome')
          return p
        },
        { replace: true },
      ),
    [setParametres],
  )
  /** The elements whose "je l'ai" or removal is on its way: a second click waits. */
  const [elementsEnCours, setElementsEnCours] = useState<ReadonlySet<string>>(new Set())
  /** The whole work waits for its console: the source lists several, only the owner knows which. */
  const [consoleDemandee, setConsoleDemandee] = useState(false)

  // The work as the collection sees it: its elements, its counts, its next release.
  // The edition asked in the address; none: the one the server chooses. Displaying one is not following it.
  const askedEdition = parametres.get('edition')
  const showEdition = (nom: string) =>
    setParametres(
      (p) => {
        p.set('edition', nom)
        return p
      },
      { replace: true, state: cameFrom },
    )
  const workQuery = useQuery({
    queryKey: queryKeys.works.detailInEdition(entityId, askedEdition),
    queryFn: () => fetchWork(entityId, askedEdition),
    // The grid stays while another edition of the same work is read.
    placeholderData: (previous) => (previous?.entityId === entityId ? previous : undefined),
  })
  const work = workQuery.data ?? null
  // "Pas ce tome": the work view says nothing of it once the series is paused, the list does.
  const exclusionsQuery = useQuery({ queryKey: queryKeys.works.exclusions, queryFn: listExclusions, enabled: !estInvite })
  const ecartes = new Set(exclusionsQuery.data?.filter((x) => x.entityId === entityId).map((x) => x.elementKey))

  const entityQuery = useQuery({ queryKey: queryKeys.entities.detail(entityId), queryFn: () => getEntity(entityId) })
  const ownershipsQuery = useQuery({ queryKey: queryKeys.ownerships(entityId), queryFn: () => listOwnerships(entityId) })
  const experiencesQuery = useQuery({ queryKey: queryKeys.experiences(entityId), queryFn: () => listExperiences(entityId) })
  const tagsQuery = useQuery({ queryKey: queryKeys.tags.all, queryFn: listTags })
  const relFromQuery = useQuery({ queryKey: queryKeys.relationships.from(entityId), queryFn: () => relationshipsFrom(entityId) })
  const relToQuery = useQuery({ queryKey: queryKeys.relationships.to(entityId), queryFn: () => relationshipsTo(entityId) })
  const entityTypesQuery = useQuery({ queryKey: queryKeys.entityTypes.all, queryFn: listEntityTypes })
  const followedQuery = useQuery({
    queryKey: queryKeys.followedEdition(entityId),
    queryFn: () => listFollowedEdition(entityId),
  })

  /**
   * "Je l'ai" on a missing volume - one click, nothing to fill in.
   *
   * The volume panel no longer opens on this path: it only existed there
   * to carry the condition and price form, which is gone (see the previous
   * batch). It remains the surface of an OWNED volume, where it manages a
   * real copy - price paid, rating, sold/lost, past copies.
   *
   * `quickAdd` finds or creates the volume by (title, number, edition), as
   * everywhere else: nothing new is invented here.
   */
  const ajoutTome = useMutation({
    ...suiviDuGeste,
    mutationFn: async (tome: {
      entityTypeId: string
      titre: string
      numero: number
      edition?: string
      /** Called as soon as the copy exists: the cover that follows can take thirty seconds. */
      quandEcrit?: (resultat: QuickAddResponse) => void
    }) => {
      const resultat = await quickAdd({
        entityTypeId: tome.entityTypeId,
        title: tome.titre,
        condition: 'NEW',
        volumeNumber: tome.numero,
        edition: tome.edition,
      })

      // Ownership is written: the screen shows it RIGHT AWAY. What
      // follows (the cover) is a search at providers, from two
      // to thirty seconds depending on their mood - the tile stayed "missing"
      // all that time, and the E2E flow measured it (2026-09-05).
      invaliderApresPossession(queryClient)
      tome.quandEcrit?.(resultat)

      // The cover of the volume, searched right away - and without asking anything.
      //
      // `quickAdd` only saves one if the caller gives it one: a volume
      // added with one click from the grid was therefore born without an image, while
      // those coming from a proposal had one. Seen on Death Note.
      //
      // Best-effort by nature: quota exceeded, silent provider or no
      // match simply leave the volume without a cover - never an
      // error on screen for an add that did succeed. The grouped
      // catch-up stays available from Ma collection (see backfillCovers).
      if (resultat.variantId) {
        try {
          const trouves = await searchVolumes(tome.entityTypeId, tome.titre, indicesDe(entityQuery.data?.attributes))
          const correspondance = findBestCoverMatch(trouves.volumes, {
            attributes: { volumeNumber: tome.numero, edition: tome.edition },
          })
          if (correspondance?.imageUrl) {
            await mergeVariantAttributes(resultat.entityId, resultat.variantId, {
              coverImageUrl: correspondance.imageUrl,
            })
          }
        } catch {
          // See above: the add comes first, the cover is a bonus.
        }
      }
      return resultat
    },
    onSuccess: () => invaliderApresPossession(queryClient),
  })

  /**
   * Clicking an OWNED volume turns it back into missing.
   *
   * It is the opposite gesture of "Je l'ai", and the only way left to leave
   * the third state since the volume panel is gone (user
   * decision of 2026-08-27: keep only owned / wish / missing, no more
   * rating at group level).
   *
   * Deletes the Ownership rather than marking it sold: "vendu" and
   * "perdu" were removed with the panel, so only one meaning is left for
   * this gesture - I no longer have it.
   */
  /**
   * Remove copies, with the possibility of going back.
   *
   * <p>The removal DELETES the Ownership: neither "vendu" nor "perdu" remain
   * since Batch 55, so nothing keeps a trace of it. One click too many
   * thus erased the real acquisition date. Seen on 2026-08-28 on a volume
   * that went from 26/08 to 28/08.
   *
   * <p>Same convention as the wishes (see useWishlist): a short message and
   * "Annuler", for any removal - a volume, a game, a whole work, several
   * copies. The undo puts each copy back with its date, condition, note and
   * console; its price is the new price the server knows, as for any add.
   */
  const retraitTome = useMutation({
    ...suiviDuGeste,
    mutationFn: async (retrait: {
      retires: OwnershipResponse[]
      /** What was removed, for the message ("Marins retiré"); a volume of the shelf otherwise. */
      libelle?: string
    }) => {
      for (const possession of retrait.retires) {
        await deleteOwnership(possession.id)
      }
      return retrait
    },
    onSuccess: ({ retires, libelle }) => {
      invaliderApresPossession(queryClient)
      if (retires.length === 0) return
      toast(retires.length > 1 ? `${retires.length} exemplaires retirés` : `${libelle ?? 'Tome'} retiré`, {
        label: 'Annuler',
        onAction: () => void annulerRetrait(retires),
      })
    },
  })

  async function annulerRetrait(retires: OwnershipResponse[]) {
    try {
      for (const copie of retires) await reinstateOwnership(copie)
    } catch {
      toast('L’annulation a échoué : vérifie tes tomes, certains manquent peut-être encore.')
    } finally {
      invaliderApresPossession(queryClient)
    }
  }

  const ajoutOeuvre = useMutation({
    ...suiviDuGeste,
    mutationFn: (console?: string) =>
      quickAdd({ entityTypeId: entity!.entityTypeId, title: entity!.title, condition: 'NEW', platform: console }),
    onSuccess: () => {
      invaliderApresPossession(queryClient)
      toast(`${entity?.title} ajouté`)
    },
  })

  /** "Je l'ai" on an element lot 211's route can own (possedableEnUnClic). */
  const possederElement = useMutation({
    ...suiviDuGeste,
    mutationFn: (element: WorkElementDto) => ownWorkElement(entityId, element.key, work?.edition ?? null),
    onSuccess: (_work, element) => {
      invaliderApresPossession(queryClient)
      if (proposerDeContinuer(element.label)) return
      toast(`${element.label} ajouté`)
    },
  })

  const statutMutation = useMutation({
    mutationFn: (statut: CollectorStatus) => setCollectorStatus(entityId, statut),
    onSuccess: () => invalidateAfterCollectorStatus(queryClient),
  })

  /** The total of the edition the work is counted in, typed or cleared by hand (lot 207's route). */
  const totalMutation = useMutation({
    mutationFn: (total: number | null) => setEditionTotal(entityId, groupeActif?.editionName || null, total),
    onSuccess: () => {
      invaliderApresPossession(queryClient)
      if (entity && groupeActif) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.purchaseAnalysis.edition(entity.title, groupeActif.editionName),
        })
      }
    },
  })

  const renameMutation = useMutation({
    mutationFn: (title: string) => renameEntity(entityId, title),
    onSuccess: () => {
      invalidateAfterWorkLooks(queryClient)
      setEditingTitle(false)
    },
  })
  /**
   * "Recharger depuis la source" for THIS work: its information, then
   * the covers of its volumes.
   *
   * <h2>One gesture, because it is one question</h2>
   * "Ask the source again what it knows." The cover catch-up
   * already existed here, but the attributes of the work (mangaka, status, number
   * of volumes, series cover) were only copied AT THE TIME OF THE ADD and never
   * again - an ongoing series kept forever the number of volumes of the
   * day it was added. Two buttons side by side for "reload" and
   * "reload also" would have helped nobody (user request of
   * 2026-08-27: "je veux un bouton pour recharger les images ou les infos
   * api").
   *
   * <h2>Order matters</h2>
   * Information first: if the source tells us the mangaka, the
   * volume search that follows uses it to aim right. The covers of
   * volumes go through the same catch-up as Ma collection, for one series.
   */
  // Administrator: the AI is asked again for the new price of each edition.
  // Nobody types a price (owner, 2026-12-10).
  const prixMutation = useMutation({
    mutationFn: () => recalculateNewPrices(entityId),
    onSettled: () => invaliderApresPrixRecalcule(queryClient),
  })

  const rechargerMutation = useMutation({
    mutationFn: async () => {
      const oeuvre = entityQuery.data!
      let infos = 0
      let sansCorrespondance = false
      let fournisseurMuet = false
      let attributs = oeuvre.attributes

      let candidats = null
      try {
        candidats = await rechercherOeuvrePossedee(oeuvre.entityTypeId, oeuvre.title)
      } catch {
        // A source that does not answer is NOT an unknown work - same
        // distinction as in batch 58, on the server side. The covers are tried
        // anyway: they do not depend on the same providers.
        fournisseurMuet = true
      }

      if (candidats) {
        let candidat = candidatCorrespondant(candidats, oeuvre)
        if (!candidat) {
          sansCorrespondance = true
        } else {
          // What the search does not give (a board game's cover, players,
          // designers: batch 160). A silent source answers {} and the search
          // result is used alone, as before.
          const identifiants = identifiantsSource({ ...oeuvre.attributes, ...candidat.attributes })
          if (Object.keys(identifiants).length > 0) {
            try {
              candidat = avecDetails(candidat, await detailsOeuvre(oeuvre.entityTypeId, identifiants))
            } catch {
              fournisseurMuet = true
            }
          }
          const aEcrire = attributsARecharger(candidat, oeuvre)
          if (Object.keys(aEcrire).length > 0) {
            // origine=source: the server keeps the keys entered by hand
            // and does not rewrite them, even if this filter were bypassed.
            await mergeEntityAttributes(entityId, aEcrire, 'source')
            infos = Object.keys(aEcrire).length
            attributs = { ...attributs, ...aEcrire }
          }
        }
      }

      // The list of volumes too, forcing the source (Batch 121): the durable
      // cache never expires, and a list saved while a
      // provider was silent would stay incomplete forever - "Ajouter un
      // tome" would never offer the missing ones. A source that does not
      // answer does not make the rest of the reload fail.
      try {
        await searchVolumes(oeuvre.entityTypeId, oeuvre.title, { ...indicesDe(attributs), forceRefresh: true })
        await queryClient.invalidateQueries({ queryKey: queryKeys.tomesProposes(oeuvre.entityTypeId, oeuvre.title) })
      } catch {
        fournisseurMuet = true
      }

      const jaquettes = await rattraperJaquettes(
        { ...oeuvre, attributes: attributs },
        oeuvre.entityTypeId,
        searchVolumes,
        (id, variantId, url) => mergeVariantAttributes(id, variantId, { coverImageUrl: url }),
      )

      return {
        infos,
        sansCorrespondance,
        trouvees: jaquettes.trouvees,
        fournisseurMuet: fournisseurMuet || jaquettes.fournisseurMuet,
      }
    },
    onSuccess: () => invalidateAfterWorkLooks(queryClient),
  })

  // Administrator: one volume asked again at the source, forcing it, to find its cover.
  const rechargerTomeMutation = useMutation({
    mutationFn: async (variante: VariantDto) => {
      const oeuvre = entityQuery.data!
      const reponse = await searchVolumes(oeuvre.entityTypeId, oeuvre.title, { ...indicesDe(oeuvre.attributes), forceRefresh: true })
      const url = reponse.quotaExceeded ? null : findBestCoverMatch(reponse.volumes, variante)?.imageUrl
      if (url) await mergeVariantAttributes(entityId, variante.id, { coverImageUrl: url })
      return url ? 'Jaquette trouvée' : reponse.quotaExceeded ? 'Source muette, réessaie plus tard' : 'Aucune jaquette à la source'
    },
    onSuccess: () => invalidateAfterWorkLooks(queryClient),
  })

  const coverMutation = useMutation({
    mutationFn: (url: string) => mergeEntityAttributes(entityId, { [COVER_IMAGE_ATTRIBUTE_KEY]: url }),
    onSuccess: () => {
      invalidateAfterWorkLooks(queryClient)
      setEditingCover(false)
    },
  })
  const suivreMutation = useMutation({
    mutationFn: (nom: string) => followEdition(entityId, nom),
    onSuccess: () => invalidateAfterFollowedEdition(queryClient, entityId),
  })
  const nePlusSuivreMutation = useMutation({
    mutationFn: () => unfollowEdition(entityId),
    onSuccess: () => invalidateAfterFollowedEdition(queryClient, entityId),
  })

  // Everything below lives BEFORE the early returns: a Hook cannot
  // be called conditionally.
  const entity = entityQuery.data ?? null
  const ownerships = ownershipsQuery.data ?? []
  const experiences = experiencesQuery.data ?? []
  /** Owned, then wished, then neither: which of two pages of one volume a tile stands for. */
  const detention = (variantId: string) =>
    ownerships.some((o) => o.variantId === variantId && o.status === 'OWNED') ? 2 : wishlist.variantsVoulus.has(variantId) ? 1 : 0
  const entityType = entityTypesQuery.data?.find((t) => t.id === entity?.entityTypeId)
  const isManga = entityType?.code === 'MANGA'
  const couvertureUrl = entity ? coverImageUrlFrom(entity.attributes) : null
  const { principale: teinte } = useTeinteJaquette(couvertureUrl)
  // The cover fills the screen behind the page, blurred, and lends it its colors.
  usePleinCadre(couvertureUrl)

  /**
   * "X volumes owned out of Y", asked from the server.
   *
   * <h2>The last of the three computations</h2>
   * This page grouped the volumes by edition, re-read the Ownership records to
   * know which are owned, then sent all that back to completeness to
   * get a total. Three derivations for a question that
   * `CollectionProgressService` already answers - and the absence of ONE rule (a
   * cataloged volume without an edition joins the only named edition of the series) has
   * produced two real divergences, in batches 31 and 49. Ma collection stopped
   * recomputing in batch 51; this was the last one.
   *
   * <p>Launched in parallel with the detail page (no `enabled` on the type): it
   * only depends on the id, already in the URL. Waiting for it therefore costs nothing
   * more than the slower of the two requests - and showing nothing as long as
   * we do not know is the rule of batch 47.
   */
  const progressQuery = useQuery({
    queryKey: queryKeys.insights.progressOf(entityId),
    queryFn: () => getEntityProgress(entityId),
  })
  // The two prices of one item (owner, 2026-12-10): optional, the page reads without them.
  const prixQuery = useQuery({ queryKey: queryKeys.insights.unitPrices(entityId), queryFn: () => getUnitPrices(entityId), retry: false })

  // Only a work counted in numbered editions has some (the progress of the
  // server says so): its volumes are owned and wished by their number.
  const groupes = progressQuery.data?.editions ?? []
  const compteParEditions = groupes.length > 0

  // Arriving from a shelf, once the volumes are there to stand up.
  const entreeJouee = useRef(false)
  const pretePourEntree = entityQuery.isSuccess && entityTypesQuery.isSuccess && (!isManga || progressQuery.isSuccess)
  useEffect(() => {
    if (entreeJouee.current || !retour?.depuisOeuvre || !pretePourEntree) return
    entreeJouee.current = true
    animerEntreeFiche()
  }, [retour?.depuisOeuvre, pretePourEntree])
  const editionSuivie = followedQuery.data?.[0]?.editionName ?? null
  // Every gesture of the page goes to the edition the grid shows.
  const groupeActif = editionOnDisplay(groupes, work)
  const totalEditable = !estInvite && !!groupeActif && groupeActif.editionName !== '' && groupes.includes(groupeActif)
  // The shape the type declares; null for a custom type left as created: the whole cover.
  const forme = declaredAspectClassName(entityType)

  // A detail page can exist without any volume - added to the wishes, or
  // created by an add that found nothing. It is the same "quels tomes
  // possèdes-tu ?" as the preview, so the same hook (see
  // usePropositionTomes): a single implementation for both screens.
  const proposition = usePropositionTomes({
    entityTypeId: entity?.entityTypeId ?? '',
    titre: entity?.title ?? '',
    attributs: entity?.attributes ?? {},
    entityId,
    modeEdition,
    // `progressQuery.isSuccess` as much as the count: Hooks also run
    // while the progress is in flight, where `groupes` is still
    // empty - without this guard, a series that has twelve volumes would trigger a
    // volume search at providers on every opening of a detail page.
    //
    // Never for a visitor: this is the "quels tomes possèdes-tu ?" of an ADD,
    // and the volume search behind it asks providers for every edition.
    actif: !!entity && isManga && progressQuery.isSuccess && groupes.length === 0 && !estInvite,
  })

  const editionInfoQuery = useQuery({
    queryKey: queryKeys.purchaseAnalysis.edition(entity?.title ?? '', groupeActif?.editionName ?? ''),
    queryFn: () => findEdition(entity!.title, groupeActif!.editionName, entityId),
    enabled: !!entity && !!groupeActif && groupeActif.editionName !== '',
    retry: false,
  })
  const editionInfo = editionInfoQuery.isSuccess ? editionInfoQuery.data : null

  // Progress is part of what we wait for: without it, the grid would say
  // "aucun tome" to a series that has twelve (see batch 47).
  // Before the guards below, like any Hook: the page renders nothing as long as
  // the work is not there, and the draft resets as soon as it
  // arrives (see useBrouillonInspecteur).
  const remarqueQuery = useQuery({ queryKey: queryKeys.works.remark(entityId), queryFn: () => fetchRemark(entityId), enabled: !estInvite })
  const remarques = remarqueQuery.data ?? ''
  const attributsEtRemarque = useMemo(() => ({ ...entityQuery.data?.attributes, note: remarques }), [entityQuery.data, remarques])
  const brouillon = useBrouillonInspecteur({
    entityId,
    entityTitle: entity?.title ?? '',
    attributes: attributsEtRemarque,
    champsSaisis: entity?.champsSaisis ?? AUCUN,
    customFieldKeys: entityType?.customFieldKeys ?? AUCUN,
    clesSourceProposees: isManga ? CLES_SOURCE_MANGA : AUCUN,
    // The reference edition belongs to the shared catalog: only an administrator
    // edits it (the server answers 403 to the others). Without an edition here,
    // the inspector neither shows its fields nor tries to save them.
    edition:
      compte?.admin === true && groupeActif && groupeActif.editionName !== ''
        ? { nom: groupeActif.editionName, info: editionInfoQuery.isSuccess ? editionInfoQuery.data : null }
        : null,
  })

  if (entityQuery.isPending || progressQuery.isPending) return <SqueletteFiche />
  if (entityQuery.isError) return <ErrorBanner message={entityQuery.error.message} />
  if (progressQuery.isError) return <ErrorBanner message={progressQuery.error.message} />
  if (!entity) return null

  const totalTomes = groupeActif?.totalVolumes ?? null
  const tuiles = groupeActif ? buildTiles(groupeActif, entity.variants, detention) : []

  const auteur = creatorFrom(entity.attributes)
  const ongoing = isSeriesOngoing(entity.attributes)
  const terminee = ongoing === false
  const statut = statutAffiche(entity.attributes)
  const statutSerie = libelleStatutSerie(entity.attributes.seriesStatus)
  const startYear = typeof entity.attributes.startYear === 'string' ? entity.attributes.startYear : null
  const endYear = typeof entity.attributes.endYear === 'string' ? entity.attributes.endYear : null
  const annees = startYear ? (endYear ? `${startYear} → ${endYear}` : ongoing ? `Depuis ${startYear}` : startYear) : null
  const notes = experiences.map((e) => e.rating).filter((r): r is number => r !== null)
  const meilleureNote = notes.length > 0 ? Math.max(...notes) : null
  // The heart of the top band only applies to a work that is owned as a
  // single piece. For a manga, the series is a GROUP: we do not want
  // "Naruto", we want volume 47 - and it is the grid that says it.
  // While reading, the PERSONAL column only shows what exists: five stacked
  // "Aucune" / "Pas encore" lines said five times that nothing was there
  // (UI review of 2026-10-13). Edit mode still shows every readout.
  // The console of a copy decides its place on the shelves: a fact of this page.
  const exemplairesDeJeu =
    entityType?.code === 'VIDEO_GAME' && !estInvite ? ownerships.filter((o) => o.status === 'OWNED' && !o.variantId) : []
  const avecTomes = entity.variants.length > 0 || groupes.length > 0 || isManga
  const faitsAffiches: Fait[] = [
    ...exemplairesDeJeu.map((exemplaire) => ({
      libelle: 'Console',
      large: true,
      valeur: <ConsoleExemplaire exemplaire={exemplaire} consoles={consolesDeLOeuvre(entity.attributes)} />,
    })),
    ...faitsDeLOeuvre(entityType?.code, entity.attributes),
    ...faitsDeValeur(prixQuery.data ?? [], groupeActif?.editionName ?? null),
  ]
  /**
   * A single "Éditer" for the whole page (user request of
   * 2026-09-04): it opens the personal editors - ranking, rating and
   * readings, tags - and turns the fields of the inspector into input
   * fields, in the same place (see useBrouillonInspecteur). The draft
   * restarts from the database each time the mode is left.
   */
  function basculerModeEdition() {
    if (!modeEdition) {
      setModeEdition(true)
      return
    }
    // "Terminer" with a modified draft: we throw nothing away without
    // saying so. An inline panel under the inspector, same idiom as the
    // deletions (see EntityTypesPage) - no window.confirm.
    if (brouillon.modifie) {
      setSortieDemandee(true)
      return
    }
    setModeEdition(false)
  }
  function terminerEdition() {
    brouillon.annuler()
    setSortieDemandee(false)
    setModeEdition(false)
  }
  const layout = layoutOf(work, terminee, compteParEditions)
  const jaquettesManquantes = variantsMissingCover(entity).length
  const reviewOnPage = !estInvite && !!entityType?.allowedExperienceTypes.length
  const dansEnvies = !!wishlist.entryFor(entityId)
  const suivie = suivis.estSuivie(entityId)
  const possedee = ownerships.some((o) => o.status === 'OWNED')
  const tomesVoulus = wishlist.variantsVoulus

  // `totalVolumes` ALONE, never the number of cataloged volumes as a fallback: that
  // fallback announced "2 tomes possédés sur 2" to someone whose edition
  // was never filled in - a collection declared complete while
  // the application knows nothing about its size. It contradicted the comment of
  // CartesEditions right next to it ("deducing it from the number of volumes a
  // search BROUGHT BACK would poison the completeness engine") and the
  // documentation of EditionAffichee.total ("null as long as no source
  // knows it"). Found by the end-to-end flow of flow 8.
  const editionsAffichees: EditionAffichee[] = groupes.map((groupe) => ({
    nom: groupe.editionName,
    editeur: groupe.editionName === groupeActif?.editionName ? otherThan(groupe.editionName, editionInfo?.publisher) : null,
    total: groupe.totalVolumes ?? null,
    possedes: groupe.ownedVolumeNumbers.length,
  }))

  // One edition is a word over the title, its name and its publisher; several are a choice over the grid.
  const editionUnique =
    groupes.length === 1 && (work?.editions.length ?? 0) <= 1 && !estInvite
      ? [editionsAffichees[0].nom, editionsAffichees[0].editeur].filter(Boolean).join(' · ')
      : ''

  async function basculerEnvies() {
    const entree = wishlist.entryFor(entityId)
    if (entree) wishlist.remove(entree.id, { entityId })
    else await wishlist.addAsync({ entityId })
  }

  /**
   * "Je le veux" / "Retirer" on ONE volume of the displayed edition.
   *
   * The volume is designated by its number and not by its id: on a detail
   * page, most missing volumes are deduced from the total of the edition
   * and are cataloged nowhere. It is the backend that makes them exist
   * along the way (see TomeResolver), without ever creating an ownership.
   */
  function ajouterUnTome(numero: number, edition = groupeActif?.editionName, quandFini?: () => void) {
    if (!entity) return
    ajoutTome.mutate(
      {
        entityTypeId: entity.entityTypeId,
        titre: entity.title,
        numero,
        edition: edition || undefined,
        quandEcrit: (resultat) => {
          quandFini?.()
          if (proposerDeContinuer(`Tome ${numero}`)) return
          toast(`Tome ${numero} ajouté`, annulerAjout([resultat]))
        },
      },
      { onError: () => quandFini?.() },
    )
  }

  /**
   * A volume added to a series one paused or keeps as it is (A-19.5): the
   * message asks, it never decides. True when it was said.
   */
  function proposerDeContinuer(libelle: string): boolean {
    if (!work || work.collectorStatus === 'ONGOING' || !work.collectorStatusChosen) return false
    toast(`${libelle} ajouté. Tu complètes ${work.title} ?`, { label: 'Oui, je la complète', onAction: () => statutMutation.mutateAsync('ONGOING') })
    return true
  }

  /** Undoing an add: the copies were just created, so nothing is lost with them. */
  const annulerAjout = (ajouts: QuickAddResponse[]) => annulationAcquisition(ajouts, queryClient, toast, () => toast('Ajout annulé'))

  function basculerEnvieDuTome(numero: number, groupe = groupeActif) {
    const tuile = entity && groupe && buildTiles(groupe, entity.variants, detention).find((t) => t.volumeNumber === numero)
    const entree = tuile?.variant ? wishlist.entryForVariant(tuile.variant.id) : undefined
    const cible = { entityId, volumeNumber: numero, edition: groupe?.editionName || undefined }
    if (entree) wishlist.remove(entree.id, cible)
    else wishlist.add(cible)
  }

  // The kicker over the title: the category, who made it, how far the source says it is.
  const kicker = [
    entityType?.label,
    auteur,
    statut?.libelle.toLowerCase(),
    editionUnique || annees,
    ...partieDuJeu(entityType?.code, entity.attributes),
    [...new Set(exemplairesDeJeu.map((copie) => copie.platform))].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' · ')

  function attendre(cle: string, enCours: boolean) {
    setElementsEnCours((avant) => {
      const apres = new Set(avant)
      if (enCours) apres.add(cle)
      else apres.delete(cle)
      return apres
    })
  }

  /** The work read again: until then the element still looks missing, and one more click would add a second copy. */
  const oeuvreRelue = () => queryClient.invalidateQueries({ queryKey: queryKeys.works.detail(entityId) }, { cancelRefetch: false })
  const liberer = (cle: string) => void oeuvreRelue().finally(() => attendre(cle, false))

  /** "Je l'ai" on an element of the grid, by the path its data allows (see gesteJeLAi). */
  function jeLAi(element: WorkElementDto) {
    const geste = gesteJeLAi(element, compteParEditions)
    if (geste === 'numero' && element.number !== null) {
      attendre(element.key, true)
      ajouterUnTome(element.number, groupeActif?.editionName, () => liberer(element.key))
    } else if (geste === 'element') {
      attendre(element.key, true)
      possederElement.mutate(element, { onSettled: () => liberer(element.key) })
    } else if (geste === 'oeuvre') {
      // Several consoles: ask which one, in place. One: it is that one.
      if (consolesDeLOeuvre(entity!.attributes).length > 1) {
        setConsoleDemandee(true)
        return
      }
      ajouterOeuvre(consolesDeLOeuvre(entity!.attributes)[0])
    }
  }

  function ajouterOeuvre(console?: string) {
    attendre(CLE_OEUVRE_ENTIERE, true)
    ajoutOeuvre.mutate(console, {
      onSuccess: () => setConsoleDemandee(false),
      onSettled: () => liberer(CLE_OEUVRE_ENTIERE),
    })
  }

  /** The second click of a removal (the tile asked first): every active copy of that element. */
  function retirer(element: WorkElementDto) {
    const retires = copiesARetirer(element, ownerships)
    if (retires.length === 0) {
      toast(`${element.label} ne se retire pas d’ici`)
      return
    }
    attendre(element.key, true)
    retraitTome.mutate(
      { retires, libelle: element.label },
      { onSettled: () => liberer(element.key) },
    )
  }

  /**
   * Several volumes at once. One after the other, not all together: the first add
   * searches the covers at the providers and fills the server cache, the next ones
   * read it - thirty searches fired together would hit the BnF rate limit.
   */
  async function ajouterDesTomes(numeros: number[], edition: string | undefined) {
    const ajoutes: number[] = []
    const ajouts: QuickAddResponse[] = []
    for (const numero of numeros) {
      try {
        ajouts.push(await ajoutTome.mutateAsync({ entityTypeId: entity!.entityTypeId, titre: entity!.title, numero, edition: edition || undefined }))
        ajoutes.push(numero)
      } catch {
        break
      }
    }
    if (ajoutes.length === 0) {
      toast('Aucun tome ajouté')
      return
    }
    await oeuvreRelue()
    toast(
      ajoutes.length === numeros.length
        ? `Tomes ${plageDeTomes(ajoutes)} ajoutés`
        : `Tomes ${plageDeTomes(ajoutes)} ajoutés sur ${numeros.length}`,
      annulerAjout(ajouts),
    )
  }

  const vouloirDesTomes = (numeros: number[], edition: string | undefined) =>
    wishlist.addMany(numeros.map((numero) => ({ entityId, volumeNumber: numero, edition: edition || undefined })))

  /** "Je le veux" on an element: a volume by its number, a variant, or another work (an expansion, a game of the licence). */
  function basculerEnvieDe(element: WorkElementDto) {
    if (compteParEditions && element.number !== null) return basculerEnvieDuTome(element.number)
    if (element.key === CLE_OEUVRE_ENTIERE) return void basculerEnvies()
    const autre = element.linkedEntityId
    const cible = element.variantId
      ? { entityId, variantId: element.variantId }
      : element.number !== null
        ? { entityId, volumeNumber: element.number }
      : autre
        ? { entityId: autre }
        : {
            entityTypeId: entity!.entityTypeId,
            // "Armada" on the page of "7 Wonders" is "7 Wonders: Armada" everywhere else.
            title: element.key.startsWith('bgg-') && !element.label.includes(entity!.title) ? `${entity!.title}: ${element.label}` : element.label,
            attributes: { ...sourceIdOf(element), [COVER_IMAGE_ATTRIBUTE_KEY]: element.coverImageUrl },
          }
    const entree = element.variantId ? wishlist.entryForVariant(element.variantId) : autre ? wishlist.entryFor(autre) : undefined
    if (entree) wishlist.remove(entree.id, cible)
    else wishlist.add(cible)
  }

  const avis = work && reviewOnPage && experiencesQuery.data && (
    <MonAvis key={entityId} entityId={entityId} types={entityType!.allowedExperienceTypes} experiences={experiences} />
  )
  // A grid of covers leaves room under the large one; a grid of numbers, or none, does not.
  const seul = !!work && layout.pieces.length === 0
  const avisSousJaquette = !seul && !asNumbers(layout.pieces)

  return (
    <>
      <div data-fiche-ambiance="" className="flex min-w-0 flex-col gap-7 md:gap-[38px]">
        <div className="flex items-center justify-between gap-3 md:-mb-3.5">
          {/* Always there: an app installed in full screen has no Back button. A
              received link or a reload has no origin: the natural parent, then. */}
          <button
            type="button"
            onClick={() => {
              const vers = retour ?? (estInvite ? { to: '/add', libelle: 'Catalogue' } : { to: '/collection', libelle: 'Collection' })
              naviguerAvecVol(
                vers.depuisOeuvre ? refJaquette.current : null,
                () => navigate(vers.to, { state: { position: vers.position } }),
                `[data-oeuvre="${vers.depuisOeuvre}"] [data-face]`,
              )
            }}
            className="relative z-[1] flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-textDim hover:text-textPrimary"
          >
            <ArrowLeft size={15} />
            {retour?.libelle ?? (estInvite ? 'Catalogue' : 'Collection')}
          </button>

          <div className="flex items-center gap-2">
            {groupeActif && !estInvite && (
              <button
                type="button"
                aria-label="Analyser une annonce"
                onClick={() =>
                  navigate('/purchase-analysis', {
                    state: {
                      seriesTitle: entity.title,
                      editionName: groupeActif.editionName,
                      // The analysis is no longer a destination of the navigation
                      // (batch 137): it says where the user comes from, and it is here.
                      retour: { to: `/entity/${entityId}`, libelle: entity.title },
                    },
                  })
                }
                className={`${OUTIL} max-md:w-[46px] md:px-5`}
              >
                <Tag size={18} aria-hidden="true" />
                <span className="max-md:hidden">Analyser une annonce</span>
              </button>
            )}
            {!estInvite && (
              <button
                type="button"
                aria-label={favoris.estFavori(entityId) ? 'Retirer des favoris' : 'Mettre en favori'}
                title={favoris.estFavori(entityId) ? 'Retirer des favoris' : 'Mettre en favori'}
                aria-pressed={favoris.estFavori(entityId)}
                disabled={favoris.isPending}
                onClick={() => favoris.basculer(entityId)}
                className={`${OUTIL} w-[46px]`}
              >
                <Star size={18} className={favoris.estFavori(entityId) ? 'fill-vive text-vive' : ''} aria-hidden="true" />
              </button>
            )}
            <button
              ref={refBoutonVolet}
              type="button"
              aria-label="Notes, tags et outils"
              title="Notes, tags et outils"
              aria-expanded={voletOuvert}
              onClick={() => {
                fermerTome()
                setVoletOuvert((ouvert) => !ouvert)
              }}
              className={`${OUTIL} w-[46px]`}
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

          <WorkBoard
            key={entityId}
            title={entity.title}
            pieces={layout.pieces}
            whole={layout.whole}
            shape={forme}
            workCover={couvertureUrl}
            coverRef={refJaquette}
            head={
              <>
                <div className="flex min-w-0 flex-col gap-1">
                  {kicker && <p className="text-textDim">{kicker}</p>}
                  <h1 className="font-display text-[clamp(2.375rem,5vw,4.25rem)] leading-[1.05] font-bold tracking-[-0.035em] break-words text-textPrimary [text-wrap:balance]">
                    {entity.title}
                  </h1>
                  {work?.toCheck && (compte?.admin ? (
                    <Link
                      to="/administration/a-verifier"
                      className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-warning hover:underline"
                    >
                      <CircleHelp size={15} />
                      À vérifier
                    </Link>
                  ) : (
                    <span className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-warning">
                      <CircleHelp size={15} />
                      À vérifier
                    </span>
                  ))}
                </div>
                {workQuery.isError ? (
                  <ErrorBanner message={workQuery.error.message} />
                ) : work ? (
                  <WorkCount
                    work={work}
                    terminee={terminee}
                    ecartes={ecartes}
                    consultation={estInvite}
                    copy={ownerships.find((o) => o.status === 'OWNED')}
                    total={
                      work.totalCount === null ? (
                        <TotalOeuvre
                          total={work.totalCount}
                          provenance={provenanceDuTotal(groupeActif)}
                          editable={totalEditable}
                          enCours={totalMutation.isPending}
                          erreur={totalMutation.isError ? totalMutation.error.message : null}
                          onEnregistrer={(total) => totalMutation.mutateAsync(total)}
                        />
                      ) : null
                    }
                  />
                ) : (
                  <div className="h-64 animate-pulse rounded-[28px] bg-textPrimary/7" aria-hidden="true" />
                )}
              </>
            }
            aside={avisSousJaquette ? avis : undefined}
            question={
              consoleDemandee && !estInvite ? (
                <AjoutDirect
                  libelle="Je l'ai"
                  consoles={consolesDeLOeuvre(entity.attributes)}
                  onAjouter={(console) => ajouterOeuvre(console)}
                  enCours={ajoutOeuvre.isPending}
                  attente={false}
                  erreur={null}
                  apres={
                    <button type="button" onClick={() => setConsoleDemandee(false)} className="btn-secondaire">
                      Annuler
                    </button>
                  }
                />
              ) : undefined
            }
            readOnly={estInvite}
            busy={elementsEnCours}
            editions={work?.editions}
            edition={askedEdition !== null && workQuery.isPlaceholderData ? askedEdition : work?.edition}
            onEdition={showEdition}
            gestureOf={(element) => gesteJeLAi(element, compteParEditions)}
            onOwn={jeLAi}
            onOwnMany={compteParEditions ? (numeros) => ajouterDesTomes(numeros, groupeActif?.editionName) : undefined}
            setAside={ecartes}
            isWanted={(element) => (element.key === CLE_OEUVRE_ENTIERE ? dansEnvies : element.state === 'WANTED')}
            onWant={basculerEnvieDe}
            onWantMany={(numeros) => vouloirDesTomes(numeros, groupeActif?.editionName)}
            onSee={compteParEditions ? (element) => ouvrirTome(element.number!) : undefined}
            onRemove={retirer}
            canRemove={(element) => copiesARetirer(element, ownerships).length > 0}
          >
            {seul && (
              <div className="flex max-w-[680px] flex-col gap-6 pt-1">
                {avis}
                <ResumeOeuvre entityId={entityId} column />
                {!avecTomes && faitsAffiches.length > 0 && <FaitsFiche faits={faitsAffiches} />}
              </div>
            )}
          </WorkBoard>
          {[ownershipsQuery, experiencesQuery, relFromQuery, relToQuery, tagsQuery].some((q) => q.isError) && (
            <ErrorBanner message="Une partie de la fiche n’a pas pu être chargée." />
          )}
          {erreurDuGeste && <ErrorBanner message={erreurDuGeste.message || 'Le geste n’a pas abouti.'} />}
          {statutMutation.isError && <ErrorBanner message={statutMutation.error.message} />}

          {proposition.section}

          {/* On the page, not in the panel: nobody would look for them there. */}
          {!estInvite && <NotesFiche entityId={entityId} experiences={reviewOnPage ? experiences.filter((e) => e !== myReviewOf(experiences)) : experiences} variants={entity.variants} />}

          {!seul && <ResumeOeuvre entityId={entityId} avis={avisSousJaquette ? undefined : avis} />}
          {!seul && !avecTomes && faitsAffiches.length > 0 && <FaitsFiche faits={faitsAffiches} />}

          <RelatedWorks
            title="Dans la même série"
            note={work?.totalCount && work.totalCount > 1 && !estInvite ? `${work.ownedCount} sur ${work.totalCount}` : undefined}
            busy={wishlist.isPending}
            works={layout.related.map((element) => ({
              key: element.key,
              title: element.label,
              cover: element.coverImageUrl,
              to: element.linkedEntityId
                ? `/entity/${element.linkedEntityId}`
                : estInvite
                  ? undefined
                  : `/apercu?type=${encodeURIComponent(entity.entityTypeId)}&titre=${encodeURIComponent(element.label)}`,
              state: { retour: { to: `/entity/${entityId}`, libelle: entity.title } },
              owned: element.state === 'OWNED',
              wanted: element.state === 'WANTED',
              busy: elementsEnCours.has(element.key),
              onWant: estInvite ? undefined : () => basculerEnvieDe(element),
              onOwn: !estInvite && gesteJeLAi(element, compteParEditions) ? () => jeLAi(element) : undefined,
            }))}
          />
          {!estInvite && entityType && <LikedWith key={`liked-${entityId}`} entityId={entityId} title={entity.title} type={entityType} />}
      </div>

      {groupeActif && tomeOuvert !== null && (
        <PopupTome numero={tomeOuvert} onFermer={fermerTome}>
          {(() => {
            const variante = tuiles.find((t) => t.volumeNumber === tomeOuvert)?.variant
            return (
              <ContenuTome
                edition={groupeActif.editionName}
                variante={variante}
                jaquetteRepli={work?.elements.find((e) => e.key === `volume-${tomeOuvert}`)?.coverImageUrl ?? couvertureUrl}
                prix={prixQuery.data?.find((p) => p.group === groupeActif.editionName)}
                exemplaires={variante ? ownerships.filter((o) => o.variantId === variante.id && o.status === 'OWNED') : []}
                voulu={!!variante && tomesVoulus.has(variante.id)}
                invite={estInvite}
              />
            )
          })()}
          {compte?.admin && tuiles.find((t) => t.volumeNumber === tomeOuvert)?.variant && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => rechargerTomeMutation.mutate(tuiles.find((t) => t.volumeNumber === tomeOuvert)!.variant!)}
                disabled={rechargerTomeMutation.isPending}
                className="btn-secondaire w-fit"
              >
                <RefreshCw size={15} />
                {rechargerTomeMutation.isPending ? 'Rechargement...' : 'Recharger depuis la source'}
              </button>
              {rechargerTomeMutation.isSuccess && rechargerTomeMutation.variables.id === tuiles.find((t) => t.volumeNumber === tomeOuvert)?.variant?.id && <span className="text-secondaire text-textDim">{rechargerTomeMutation.data}</span>}
              {rechargerTomeMutation.isError && <span className="text-secondaire text-dangerText">{rechargerTomeMutation.error.message}</span>}
            </div>
          )}
        </PopupTome>
      )}

      <VoletFiche ouvert={voletOuvert} onFermer={fermerVolet} retourFocus={refBoutonVolet}>
        <div className="flex flex-wrap items-center gap-2">
          {!estInvite && (
            <button
              type="button"
              onClick={basculerModeEdition}
              aria-pressed={modeEdition}
              className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-secondaire font-semibold whitespace-nowrap transition-colors ${
                modeEdition ? 'bg-accent text-accentInk' : 'bg-surface text-textPrimary shadow-token-sm hover:text-accentText'
              }`}
            >
              <Pencil size={14} />
              {modeEdition ? 'Terminer' : 'Éditer'}
            </button>
          )}
          {/* Whether the gaps of this work count, in the words of "Mes manques". */}
          {!estInvite && work && questionUtile(work, terminee) &&
            (work.collectorStatus === 'ONGOING' ? (
              <>
                <button type="button" disabled={statutMutation.isPending} onClick={() => statutMutation.mutate('PAUSED')} className="btn-secondaire">
                  Mettre en pause
                </button>
                <button type="button" disabled={statutMutation.isPending} onClick={() => statutMutation.mutate('DROPPED')} className="btn-secondaire">
                  Ne plus suivre
                </button>
              </>
            ) : (
              <button type="button" disabled={statutMutation.isPending} onClick={() => statutMutation.mutate('ONGOING')} className="btn-secondaire">
                Je la complète
              </button>
            ))}
          {/* The release calendar already holds every work owned or wanted: following is
              no longer offered, only undone where it was asked before (owner, 2026-12-29). */}
          {!estInvite && suivie && (
            <button type="button" disabled={suivis.isPending} onClick={() => suivis.basculer(entityId)} className="btn-secondaire">
              Ne plus suivre les sorties
            </button>
          )}
          {!estInvite && (
            <button
              type="button"
              onClick={() => {
                setCoverUrlInput(couvertureUrl ?? '')
                setEditingCover(true)
              }}
              className="flex h-11 items-center gap-1.5 rounded-full bg-surface px-3.5 text-secondaire font-semibold whitespace-nowrap text-textPrimary shadow-token-sm transition-colors hover:text-accentText"
            >
              Modifier la couverture
            </button>
          )}
          {/* A work known by its variants only has no element for itself: it is wished whole from here. */}
          {!estInvite && work && !layout.whole && !compteParEditions && !dansEnvies && !possedee && (
            <button type="button" disabled={wishlist.isPending} onClick={() => void basculerEnvies()} className="btn-secondaire">
              <Heart size={14} aria-hidden="true" />
              Je le veux
            </button>
          )}
          {/* A wish the page itself does not show: nothing else could take it back. */}
          {!estInvite && dansEnvies && (possedee || !layout.whole) && (
            <button type="button" disabled={wishlist.isPending} onClick={() => void basculerEnvies()} className="btn-secondaire">
              <Heart size={14} className="fill-current" aria-hidden="true" />
              Retirer de mes envies
            </button>
          )}
          {!estInvite && layout.whole && copiesARetirer(layout.whole, ownerships).length > 0 &&
            (retraitArme ? (
              <>
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    setRetraitArme(false)
                    retirer({ ...layout.whole!, label: entity.title })
                  }}
                  className="btn-danger"
                >
                  Confirmer le retrait
                </button>
                <button type="button" onClick={() => setRetraitArme(false)} className="btn-secondaire">
                  Garder
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setRetraitArme(true)} className="btn-secondaire">
                <Trash2 size={14} aria-hidden="true" />
                Retirer de ma collection
              </button>
            ))}
        </div>
        {/* A known total is corrected here, not on the page: it is rarely wrong. */}
        {totalEditable && work && work.totalCount !== null && (
          <TotalOeuvre
            total={groupeActif?.totalVolumes ?? work.totalCount}
            provenance={provenanceDuTotal(groupeActif)}
            editable={totalEditable}
            enCours={totalMutation.isPending}
            erreur={totalMutation.isError ? totalMutation.error.message : null}
            onEnregistrer={(total) => totalMutation.mutateAsync(total)}
          />
        )}

      {(editingTitle || editingCover) && (
        <div className="relative">
          <div className="flex flex-col gap-2">
            {editingTitle && (
              <ChampCorrection
                valeur={titleInput}
                onChange={setTitleInput}
                placeholder="Nom de la série"
                enCours={renameMutation.isPending}
                onValider={() => titleInput.trim() && renameMutation.mutate(titleInput.trim())}
                onAnnuler={() => setEditingTitle(false)}
              />
            )}
            {editingCover && (
              <ChampCorrection
                valeur={coverUrlInput}
                onChange={setCoverUrlInput}
                placeholder="URL de la jaquette (ex: https://...)"
                enCours={coverMutation.isPending}
                onValider={() => coverUrlInput.trim() && coverMutation.mutate(coverUrlInput.trim())}
                onAnnuler={() => setEditingCover(false)}
              />
            )}
            {renameMutation.isError && <ErrorBanner message={renameMutation.error.message} />}
            {coverMutation.isError && <ErrorBanner message={coverMutation.error.message} />}
          </div>
        </div>
      )}

        {avecTomes && faitsAffiches.length > 0 && <FaitsFiche faits={faitsAffiches} />}

        {groupes.length > 0 ? (
          <CartesEditions
            editions={editionsAffichees}
            editionAffichee={groupeActif?.editionName ?? ''}
            editionSuivie={editionSuivie}
            onAfficher={showEdition}
            // Following an edition is a personal choice: absent for a visitor.
            onSuivre={estInvite ? undefined : (nom) => suivreMutation.mutate(nom)}
            onNePlusSuivre={estInvite ? undefined : () => nePlusSuivreMutation.mutate()}
            consultation={estInvite}
            onAjouterEdition={() => setAjoutTomeOuvert(true)}
            modeEdition={modeEdition}
          />
        ) : (
          proposition.cartesEditions
        )}

      {groupeActif && (
        <>
          <GrilleTomes
            titre={groupeActif.editionName || 'Édition non précisée'}
            plusieursEditions={groupes.length > 1}
            filtre={filtre}
            onFiltre={setFiltre}
            tuiles={tuiles}
            onChoisirTome={(numero) =>
              // A missing volume enters the collection in one gesture: nothing to
              // fill in, nothing to lose.
              ajouterUnTome(numero)
            }
            onRetirerTome={(numero) => {
              // Removal only comes on the second gesture - the tile asks
              // the question (see GrilleVolumes): it deletes the copy, and
              // "Annuler" has only six seconds to give it back.
              const tuile = tuiles.find((t) => t.volumeNumber === numero)
              if (tuile?.status === 'owned' && tuile.variant) {
                retraitTome.mutate({ retires: ownerships.filter((o) => o.variantId === tuile.variant!.id) })
              }
            }}
            onJeLAi={(numero) =>
              ajouterUnTome(numero)
            }
            onJeLesAi={(numeros) => ajouterDesTomes(numeros, groupeActif?.editionName)}
            tomesVoulus={tomesVoulus}
            onBasculerEnvie={(numero) => basculerEnvieDuTome(numero)}
            onJeLesVeux={(numeros) =>
              vouloirDesTomes(numeros, groupeActif?.editionName)
            }
            modeEdition={modeEdition}
            onAjouterTome={() => setAjoutTomeOuvert(true)}
            onVoirTome={ouvrirTome}
            // A visitor sees the volumes of the edition, not holes in a
            // collection they do not have, and no "Je l'ai" / "Je le veux".
            consultation={estInvite}
            teinte={teinte}
            jaquetteSerie={couvertureUrl}
          />

          <div className="pt-4 empty:hidden">
            <AddVolumeSection
              entityId={entityId}
              entityTypeId={entity.entityTypeId}
              title={entity.title}
              ouvert={ajoutTomeOuvert}
              onFermer={() => setAjoutTomeOuvert(false)}
            />
          </div>
        </>
      )}

      {!estInvite && !modeEdition && (
        <BasFiche
          entityId={entityId}
          experiences={experiences}
          typesDExperience={entityType?.allowedExperienceTypes ?? []}
          variants={entity.variants}
          tagIds={entity.tagIds}
          tags={tagsQuery.data ?? []}
        />
      )}

      <div className="pt-2">
        <InspecteurFiche
          teinte={teinte}
          // Nothing personal for a visitor (see InspecteurFiche).
          personnel={
            // In reading, ranking, readings and tags are on the page (see BasFiche).
            estInvite || (!modeEdition && meilleureNote === null && !remarques) ? undefined : <>
              {/* The rating LIVES on an experience (see Experience.rating): it is
                  the same editor that carries it, and offering two entry points
                  for the same data would amount to inventing a second one. */}
              {(modeEdition || meilleureNote !== null) && (
              <ReleveInspecteur
                libelle="Ma note">
                {meilleureNote !== null ? (
                  <span className="font-display text-[23px] leading-tight font-semibold tracking-[-0.02em] text-accentText">
                    {meilleureNote} / 10
                  </span>
                ) : (
                  <span className="text-secondaire text-faint">Pas encore notée</span>
                )}
              </ReleveInspecteur>
              )}
              {(modeEdition || remarques) && (
              <ReleveInspecteur libelle="Mes remarques">
                {modeEdition ? (
                  <textarea
                    value={brouillon.attributs.valeur('note')}
                    onChange={(e) => brouillon.attributs.saisir('note', e.target.value)}
                    rows={3}
                    placeholder="Ce que tu veux retenir sur cette œuvre…"
                    aria-label="Mes remarques"
                    maxLength={10_000}
                    // Not read yet: typing here would replace it unseen.
                    disabled={!remarqueQuery.isSuccess}
                    className="champ w-full"
                  />
                ) : remarques ? (
                  <span className="text-secondaire whitespace-pre-line text-textPrimary">{remarques}</span>
                ) : (
                  <span className="text-secondaire text-faint">Aucune</span>
                )}
              </ReleveInspecteur>
              )}
              {modeEdition && (
              <ReleveInspecteur
                libelle={libelleSectionExperiences(entityType?.allowedExperienceTypes ?? [])}>
                {experiences.length === 0 ? (
                  <span className="text-secondaire text-faint">Aucune enregistrée</span>
                ) : (
                  <span className="flex flex-col gap-0.5">
                    {experiences.slice(0, 4).map((experience) => {
                      const tome = entity.variants.find((v) => v.id === experience.variantId)
                      return (
                        <span key={experience.id} className="text-secondaire text-textPrimary">
                          · {tome ? variantLabel(tome) : entity.variants.length > 0 ? 'Série entière' : libelleExperienceType(experience.experienceType)}
                        </span>
                      )
                    })}
                    {experiences.length > 4 && (
                      <span className="text-secondaire text-faint">· et {experiences.length - 4} autres</span>
                    )}
                  </span>
                )}
              </ReleveInspecteur>
              )}
              {/* The tags floated under the three readouts, without a heading: they
                  therefore had nothing to carry their own entry point. */}
              {modeEdition && (
              <ReleveInspecteur
                libelle="Tags">
                <div className="flex flex-wrap items-center gap-1.5">
                  {entity.tagIds.length === 0 ? (
                    <span className="text-secondaire text-faint">Aucun tag</span>
                  ) : (
                    (tagsQuery.data ?? [])
                      .filter((tag) => entity.tagIds.includes(tag.id))
                      .map((tag) => (
                        <Chip key={tag.id} label={tag.label} />
                      ))
                  )}
                </div>
              </ReleveInspecteur>
              )}
            </>
          }
          oeuvre={
            !modeEdition && (!avecTomes || !entity.attributes[RELEASE_DATE_ATTRIBUTE_KEY]) ? undefined : modeEdition ? (
              // The SAME rows as in reading, as input fields - all of them,
              // even empty, this is where one completes what the source did not
              // give (user request of 2026-09-05). The status is entered
              // in the SOURCE column ("Statut source"), where it comes from.
              <div className="flex flex-col">
                {brouillon.attributs.clesOeuvre.map((cle) => (
                  <RangeeInspecteur key={cle} libelle={libelleDe(cle)} saisie saisi={brouillon.attributs.saisi(cle)}>
                    <ChampInspecteur
                      id={`oeuvre-${cle}`}
                      type={cle === RELEASE_DATE_ATTRIBUTE_KEY ? 'date' : 'text'}
                      ariaLabel={libelleDe(cle)}
                      valeur={brouillon.attributs.valeur(cle)}
                      onChange={(v) => brouillon.attributs.saisir(cle, v)}
                    />
                  </RangeeInspecteur>
                ))}
                {brouillon.edition && (
                  <>
                    <div className="pt-3 pb-1 text-faint surtitre">
                      Édition « {brouillon.edition.nom} »
                    </div>
                    <RangeeInspecteur libelle="Éditeur" saisie>
                      <ChampInspecteur
                        id="edition-publisher"
                        valeur={brouillon.edition.publisher}
                        onChange={(publisher) => brouillon.edition?.modifier({ publisher })}
                        placeholder="Éditeur (ex: Kana)"
                      />
                    </RangeeInspecteur>
                    <RangeeInspecteur libelle="Nombre de tomes" saisie>
                      <ChampInspecteur
                        id="edition-total"
                        type="number"
                        valeur={brouillon.edition.totalVolumes}
                        onChange={(totalVolumes) => brouillon.edition?.modifier({ totalVolumes })}
                        placeholder="Nb de tomes"
                      />
                    </RangeeInspecteur>
                    <RangeeInspecteur libelle="Disponibilité" saisie>
                      <label className="flex items-center gap-2 text-secondaire text-textPrimary">
                        <input
                          type="checkbox"
                          checked={brouillon.edition.outOfPrint}
                          onChange={(e) => brouillon.edition?.modifier({ outOfPrint: e.target.checked })}
                        />
                        Édition épuisée
                      </label>
                    </RangeeInspecteur>
                    <RangeeInspecteur libelle="À venir" saisie>
                      <span className="flex flex-col gap-1.5">
                        <label className="flex items-center gap-2 text-secondaire text-textPrimary">
                          <input
                            type="checkbox"
                            checked={brouillon.edition.betterEditionAnnounced}
                            onChange={(e) => brouillon.edition?.modifier({ betterEditionAnnounced: e.target.checked })}
                          />
                          Nouvelle édition annoncée
                        </label>
                        {brouillon.edition.betterEditionAnnounced && (
                          <ChampInspecteur
                            id="edition-note"
                            valeur={brouillon.edition.betterEditionNote}
                            onChange={(betterEditionNote) => brouillon.edition?.modifier({ betterEditionNote })}
                            placeholder="Détail (ex: Perfect Edition annoncée pour 2026)"
                          />
                        )}
                      </span>
                    </RangeeInspecteur>
                  </>
                )}
              </div>
            ) : (
            <div className="flex flex-col">
              {/* "Auteur" topped the studio of a video game: the word follows the attribute read (see creatorFrom). */}
              {auteur && (
                <RangeeInspecteur libelle={isManga ? 'Mangaka' : entityType?.code === 'VIDEO_GAME' ? 'Studio' : 'Auteur'}>
                  {auteur}
                </RangeeInspecteur>
              )}
              {statut && (
                <RangeeInspecteur libelle="Statut">
                  <span className="inline-flex items-center gap-1.5" style={{ color: statut.couleur }}>
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: statut.couleur }} />
                    {statut.libelle}
                  </span>
                </RangeeInspecteur>
              )}
              {editionInfo?.publisher && <RangeeInspecteur libelle="Éditeur">{editionInfo.publisher}</RangeeInspecteur>}
              {totalTomes !== null && <RangeeInspecteur libelle="Nombre de tomes">{totalTomes}</RangeeInspecteur>}
              <RangeeDateDeSortie attributs={entity.attributes} />
            </div>
            )
          }
          sourceRepliee={!modeEdition}
          source={
            <>
              <ColonneSource attributs={entity.attributes} brouillon={modeEdition ? brouillon.attributs : undefined} />
              <span className="text-xs text-faint">
                Relations :{' '}
                {relFromQuery.data && relToQuery.data
                  ? relFromQuery.data.length + relToQuery.data.length || 'aucune'
                  : '–'}
              </span>
            </>
          }
        />
        {modeEdition && sortieDemandee && brouillon.modifie && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface2 px-4 py-3">
            <span className="text-sm text-textPrimary">Des modifications ne sont pas enregistrées.</span>
            <button
              type="button"
              onClick={() => void brouillon.enregistrer().then(terminerEdition)}
              disabled={brouillon.enCours}
              className="btn-primaire"
            >
              {brouillon.enCours ? 'Enregistrement...' : 'Enregistrer et terminer'}
            </button>
            <button type="button" onClick={terminerEdition} className="px-2 py-2 text-sm text-dangerText">
              Abandonner
            </button>
            <button type="button" onClick={() => setSortieDemandee(false)} className="px-2 py-2 text-sm text-textDim">
              Continuer d’éditer
            </button>
          </div>
        )}
        {modeEdition && (
          <div className="flex flex-wrap items-center gap-3 pt-3">
            <button
              type="button"
              onClick={() => void brouillon.enregistrer()}
              disabled={brouillon.enCours || !brouillon.modifie}
              className="btn-primaire"
            >
              {brouillon.enCours ? 'Enregistrement...' : 'Enregistrer la fiche'}
            </button>
            <button
              type="button"
              onClick={brouillon.annuler}
              disabled={brouillon.enCours || !brouillon.modifie}
              className="px-2 py-2 text-sm text-textDim disabled:opacity-50"
            >
              Annuler
            </button>
          </div>
        )}
        {brouillon.erreur && <ErrorBanner message={brouillon.erreur} />}
      </div>

      {/* The personal editors - ranking, rating and readings, tags -
          all open with edit mode, right under the inspector, at
          full width because a 240 px column cannot hold
          a form. A single "Éditer" for the whole page (user
          request of 2026-09-04): no more "Modifier" per readout. */}
      {modeEdition && !estInvite && (
        <div className="flex flex-col gap-4 pt-4">
          <TierSummarySection entityId={entityId} />
          <Carte>
            <ExperiencesSection
              entityId={entityId}
              experiences={experiences}
              allowedExperienceTypes={entityType?.allowedExperienceTypes ?? []}
              variants={entity.variants}
            />
          </Carte>
          <Carte>
            <TagsSection entityId={entityId} attachedTagIds={entity.tagIds} allTags={tagsQuery.data ?? []} />
          </Carte>
        </div>
      )}

      {/* The CATALOG: what the work and its edition ARE, and the gestures that
          make them exist or disappear. Under the same "Éditer" as the
          personal editors above, since 2026-09-04. */}
      {modeEdition && (
        <div className="flex flex-col gap-5 pt-6">
          {/* The information of the work and its edition is no longer here:
              it is entered in the inspector itself, in the place where it
              is read (user request of 2026-09-05). */}
          <Carte>
            <RelationshipsSection
              entityId={entityId}
              relationshipsFrom={relFromQuery.data ?? []}
              relationshipsTo={relToQuery.data ?? []}
            />
          </Carte>
          {!estInvite && entityType?.hasMetadataProvider && Object.keys(identifiantsSource(entity.attributes)).length === 0 && (
            <LinkToSource work={entity} />
          )}
          {!estInvite && (entityType?.builtIn === false || entityType?.code === 'COMIC') && <ChecklistSection entityId={entityId} />}
          {/* Always there, unlike the old covers button that
              only appeared when something was missing: a work whose images
              are all in place still has information to ask again
              (one more volume released, a status that becomes "terminée"). The
              count of missing covers is still announced when there are some,
              this is what is visible to the eye. */}
          {/* Administrator only (request of 2026-09-04): they are the one who
              answers for the uniform data of the instance and the quotas of the
              providers. The server ignores the forced reload for the
              other accounts. */}
          {compte?.admin && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => rechargerMutation.mutate()}
                disabled={rechargerMutation.isPending}
                className="btn-secondaire w-fit"
              >
                <RefreshCw size={15} />
                {rechargerMutation.isPending ? 'Rechargement...' : 'Recharger depuis la source'}
              </button>
              {jaquettesManquantes > 0 && !rechargerMutation.isPending && (
                <span className="text-secondaire text-textDim">
                  {jaquettesManquantes} jaquette{jaquettesManquantes > 1 ? 's' : ''} manquante
                  {jaquettesManquantes > 1 ? 's' : ''}
                </span>
              )}
              {rechargerMutation.isSuccess && (
                <span className="text-secondaire text-textDim">{resumeRechargement(rechargerMutation.data)}</span>
              )}
              {isManga && (
                <button
                  type="button"
                  onClick={() => prixMutation.mutate()}
                  disabled={prixMutation.isPending}
                  className="btn-secondaire w-fit"
                >
                  <Euro size={15} />
                  {prixMutation.isPending ? 'Calcul...' : 'Recalculer le prix'}
                </button>
              )}
              {prixMutation.isSuccess && (
                <span className="text-secondaire text-textDim">{resumePrix(prixMutation.data)}</span>
              )}
            </div>
          )}
          {prixMutation.isError && <ErrorBanner message={prixMutation.error.message} />}
          {rechargerMutation.isError && <ErrorBanner message={rechargerMutation.error.message} />}

          {/* Identity corrections stay with the rest of the editors;
              what DESTROYS lives below, in a block that says so. */}
          <button
            type="button"
            onClick={() => {
              setTitleInput(entity.title)
              setEditingTitle(true)
            }}
            className="flex min-h-11 w-fit items-center text-secondaire text-textDim underline"
          >
            Renommer l’œuvre
          </button>

          {/* Visually separated and named, at the bottom of the edit space
              (product study of 2026-08-27, section 3): a final action must
              not be found by accident in the middle of ordinary
              corrections. The confirmation lives in the button itself. */}
          <div className="mt-2 flex flex-col gap-2.5 rounded-2xl border border-danger/30 bg-dangerTint p-4">
            <span className="text-dangerText surtitre">
              Zone sensible
            </span>
            <DeleteEntitySection entityId={entityId} entityTitle={entity.title} />
          </div>
        </div>
      )}
      </VoletFiche>

      <div aria-hidden="true" className="h-14" />

      <AideFlottante
        titreSerie={entity.title}
        /* The questions depend on what the type ALLOWS. "Que me
           manque-t-il ?" is computed on the completeness of an edition: asked
           on a video game, it answered "Tes tomes n'ont pas d'édition
           précisée… Renseigne l'édition sur un tome", that is to say
           manga vocabulary in front of a work that has neither volume nor edition.
           No reading question: the app does not track readings (owner, 2026-12-10). */
        /* A visitor has no collection and no readings: their questions are
           about the work, and only those the data can answer. */
        questions={
          estInvite
            ? [
                ...(groupeActif ? [{ cle: 'volumes' as const, libelle: 'Combien de tomes compte cette édition ?' }] : []),
                ...(statutSerie ? [{ cle: 'status' as const, libelle: 'Cette série est-elle terminée ?' }] : []),
                ...(groupes.length > 0 ? [{ cle: 'editions' as const, libelle: 'Quelles éditions sont connues ?' }] : []),
                ...(auteur ? [{ cle: 'author' as const, libelle: isManga ? 'Qui est le mangaka ?' : "Qui est l'auteur ?" }] : []),
              ]
            : [
                ...(groupeActif ? [{ cle: 'missing' as const, libelle: 'Que me manque-t-il ?' }] : []),
              ]
        }
        question={question}
        onQuestion={setQuestion}
        reponse={
          question === 'missing' ? (
            <ReponseAssistant
              entityId={entityId}
              entityTitle={entity.title}
              activeGroup={groupeActif ?? null}
              missingKnownVolumes={tuiles.filter((t) => t.status !== 'owned').map((t) => t.volumeNumber)}
            />
          ) : question ? (
            <ReponseCatalogue
              question={question}
              editionName={groupeActif?.editionName ?? ''}
              totalVolumes={totalTomes}
              shownVolumes={tuiles.map((t) => t.volumeNumber)}
              editions={editionsAffichees}
              seriesStatus={statutSerie}
              ongoing={ongoing}
              years={annees}
              creator={auteur}
              creatorLabel={isManga ? 'Mangaka' : 'Auteur'}
            />
          ) : null
        }
      />
    </>
  )
}



/** What a price recalculation gave: a price, a silent AI, or no edition to price. */
function resumePrix({ editions, priced }: RecalculatedPricesDto): string {
  if (editions === 0) return 'Aucune édition à chiffrer'
  if (priced === 0) return 'L’IA n’a pas donné de prix'
  return priced === 1 ? 'Prix neuf recalculé' : `Prix neuf recalculé pour ${priced} éditions`
}

/**
 * What the reload gave, in one sentence.
 *
 * Three cases look alike on screen and call for three different gestures:
 * the source did not answer (try again), it answered but does not know
 * this work (nothing to expect from a second click), it answered and everything was
 * already up to date. Mixing them under a "nothing found" was exactly the
 * defect of batch 58.
 */
function resumeRechargement(resultat: {
  infos: number
  trouvees: number
  sansCorrespondance: boolean
  fournisseurMuet: boolean
}): string {
  const faits = [
    resultat.infos > 0
      ? `${resultat.infos} information${resultat.infos > 1 ? 's' : ''} mise${resultat.infos > 1 ? 's' : ''} à jour`
      : null,
    resultat.trouvees > 0
      ? `${resultat.trouvees} jaquette${resultat.trouvees > 1 ? 's' : ''} retrouvée${resultat.trouvees > 1 ? 's' : ''}`
      : null,
  ].filter((fait): fait is string => fait !== null)

  if (faits.length > 0) {
    // What was done comes first, even if a source stayed silent on the side:
    // the user sees the result, and the rest will be tried again.
    const reste = resultat.fournisseurMuet ? " Une source n'a pas répondu - réessaie pour le reste." : ''
    return `${faits.join(', ')}.${reste}`
  }
  if (resultat.fournisseurMuet) return "Le fournisseur n'a pas répondu - réessaie plus tard."
  if (resultat.sansCorrespondance) return "La source ne connaît pas cette œuvre sous ce titre."
  return 'Tout était déjà à jour.'
}

function ChampCorrection({
  valeur,
  onChange,
  placeholder,
  enCours,
  onValider,
  onAnnuler,
}: {
  valeur: string
  onChange: (valeur: string) => void
  placeholder: string
  enCours: boolean
  onValider: () => void
  onAnnuler: () => void
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus
        className="champ min-w-0 flex-1"
      />
      <button
        type="button"
        onClick={onValider}
        disabled={!valeur.trim() || enCours}
        className="btn-primaire shrink-0"
      >
        Enregistrer
      </button>
      <button type="button" onClick={onAnnuler} className="shrink-0 rounded-lg px-2 py-2 text-sm text-textDim">
        Annuler
      </button>
    </div>
  )
}
