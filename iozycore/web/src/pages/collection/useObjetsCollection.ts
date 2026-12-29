import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listWorks } from '@/common/api/works'
import { formatTomeCount, numeroDe } from '@/common/lib/attributsTome'
import { consolesDeLOeuvre, nomDeConsole } from '@/common/lib/consoles'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { holdsWords } from '@/common/lib/pocketCopy'
import { queryKeys } from '@/common/lib/queryKeys'
import type { FiltreCollection } from '@/common/lib/preferencesCollection'
import type { EditionProgressDto, EntityResponse } from '@/common/types/api'
import type { ObjetSalle } from './SalleCollection'
import { dosDeLOeuvre, pisteDeLOeuvre, tomesManquants } from './salles'
import { buildShelfTile, editionRepresentative, etatDeLOeuvre } from './shelfTiles'
import type { useDonneesCollection } from './useDonneesCollection'

/** What the copies say; without any, a work that only exists on one console has no doubt left. */
function consolesPour(entity: EntityResponse, desExemplaires: Set<string> | undefined): string[] {
  if (desExemplaires && desExemplaires.size > 0) return [...desExemplaires]
  const connues = consolesDeLOeuvre(entity.attributes)
  return connues.length === 1 ? [nomDeConsole(connues[0])] : []
}

/** Under a large cover: "6 sur 16", "10 tomes", or why a work I do not own is there. */
function compteDe(entity: EntityResponse, edition: EditionProgressDto | null, etat: ReturnType<typeof etatDeLOeuvre> | undefined, signal: string | undefined): string {
  if (!etat?.possede) return etat?.voulu ? (signal ?? 'Dans tes envies') : 'Suivie'
  if (entity.variants.every((v) => numeroDe(v) === null)) return ''
  const possedes = edition?.ownedVolumeNumbers.length ?? 0
  if (possedes === 0) return ''
  return edition?.totalVolumes ? `${possedes} sur ${edition.totalVolumes}` : formatTomeCount(possedes)
}

/**
 * How a work stands on a shelf, the same in a room of My collection and on the
 * shelf page of its category: both read this, so they cannot start to differ.
 */
export function useObjetsCollection(donnees: ReturnType<typeof useDonneesCollection>, filtre: FiltreCollection) {
  const { entities, entityTypes, ownerships, progression, owned, oeuvresVoulues, oeuvresSuivies, tomesVoulus } = donnees

  // The state of each work, computed once: the counters of the bar and the
  // displayed list all read it, instead of deriving it again each.
  const etats = useMemo(
    () => new Map(entities.map((e) => [e.id, etatDeLOeuvre(e, ownerships, owned, tomesVoulus, oeuvresVoulues, oeuvresSuivies)])),
    [entities, ownerships, owned, tomesVoulus, oeuvresVoulues, oeuvresSuivies],
  )

  // The server knows the volumes set aside and the paused series; until it answers, the raw count.
  const oeuvresComptees = useQuery({ queryKey: queryKeys.works.list, queryFn: listWorks }).data

  /** The volumes each work lacks: "À compléter" keeps them and starts with the shortest list. */
  const manquants = useMemo(() => {
    const comptes = new Map(oeuvresComptees?.map((o) => [o.entityId, o.missingCount]))
    return new Map(
      entities.map((e) => {
        const bruts = tomesManquants(editionRepresentative(e, progression)).length
        return [e.id, bruts === 0 ? 0 : (comptes.get(e.id) ?? bruts)]
      }),
    )
  }, [entities, progression, oeuvresComptees])

  /** The consoles said on the copies of each work. */
  const consolesDesExemplaires = useMemo(() => {
    const parOeuvre = new Map<string, Set<string>>()
    for (const o of ownerships) {
      if (o.status !== 'OWNED' || !o.platform) continue
      const consoles = parOeuvre.get(o.entityId) ?? new Set<string>()
      consoles.add(nomDeConsole(o.platform))
      parOeuvre.set(o.entityId, consoles)
    }
    return parOeuvre
  }, [ownerships])

  const objetDe = useCallback(
    (entity: EntityResponse): ObjetSalle => {
      const etat = etats.get(entity.id)
      const edition = editionRepresentative(entity, progression)
      const tomesVoulusIci =
        entity.variants.filter((v) => tomesVoulus.has(v.id)).length + (oeuvresVoulues.has(entity.id) ? 1 : 0)
      const tuile = buildShelfTile(entity, progression, {
        possede: etat?.possede ?? false,
        suivi: etat?.suivi ?? false,
        tomesVoulus: tomesVoulusIci,
        prioritaire: filtre === 'envies',
      })
      return {
        tuile,
        compte: compteDe(entity, edition, etat, tuile.signal),
        possede: etat?.possede ?? false,
        envie: !etat?.possede && Boolean(etat?.voulu),
        aDesTomes: entity.variants.some((v) => numeroDe(v) !== null),
        dosPour: (dosMax) => dosDeLOeuvre(entity, edition, tomesVoulus, dosMax),
        piste: pisteDeLOeuvre(edition),
        consoles: consolesPour(entity, consolesDesExemplaires.get(entity.id)),
        editeur:
          typeof entity.attributes.publisher === 'string' && entity.attributes.publisher.trim() !== ''
            ? entity.attributes.publisher.trim()
            : null,
      }
    },
    [etats, progression, tomesVoulus, oeuvresVoulues, filtre, consolesDesExemplaires],
  )

  /** What typing in the field finds: what one reads on the shelves and in the list, not the title alone. */
  const contient = useCallback(
    (entity: EntityResponse, texte: string) => {
      if (texte === '') return true
      const { attributes } = entity
      return holdsWords(
        [
          entity.title,
          attributes.titleEnglish,
          attributes.titleRomaji,
          creatorFrom(attributes),
          attributes.publisher,
          editionRepresentative(entity, progression)?.editionName,
          ...consolesPour(entity, consolesDesExemplaires.get(entity.id)),
          entityTypes.find((t) => t.id === entity.entityTypeId)?.label,
        ]
          .filter((morceau) => typeof morceau === 'string')
          .join(' '),
        texte,
      )
    },
    [progression, consolesDesExemplaires, entityTypes],
  )

  return { etats, manquants, objetDe, contient }
}
