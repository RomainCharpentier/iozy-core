import { grouperLignes, type GroupesAAcheter } from '@/common/lib/groupesAAcheter'
import type { ExclusionDto, ToBuyElementDto, ToBuyLineDto, WorkProgressDto } from '@/common/types/api'

export type GroupeEnVente = Exclude<keyof GroupesAAcheter, 'bientot'>

/** One type of "Mes manques" (mangas, board games…): what is on sale, and the series it does not count. */
export interface SectionManques {
  entityTypeId: string
  lignes: { ligne: ToBuyLineDto; groupe: GroupeEnVente }[]
  enPause: WorkProgressDto[]
  tellesQuelles: WorkProgressDto[]
  /** What was set aside with "Pas ce tome", with the title of its work. */
  ecartes: (ExclusionDto & { titre: string })[]
}

/**
 * The Liste view, one section per type: what is out first, then the rest of
 * the series, then the wishes. What comes later is in the Frise view. The
 * type with the most lines comes first.
 */
export function manquesParType(
  lignes: ToBuyLineDto[],
  oeuvres: WorkProgressDto[],
  aujourdHui: string,
  exclusions: ExclusionDto[] = [],
): SectionManques[] {
  const groupes = grouperLignes(lignes, aujourdHui)
  const sections = new Map<string, SectionManques>()
  const section = (entityTypeId: string) => {
    let s = sections.get(entityTypeId)
    if (!s) {
      s = { entityTypeId, lignes: [], enPause: [], tellesQuelles: [], ecartes: [] }
      sections.set(entityTypeId, s)
    }
    return s
  }
  for (const groupe of ['sortis', 'suite', 'envies'] as const) {
    for (const ligne of groupes[groupe]) section(ligne.entityTypeId).lignes.push({ ligne, groupe })
  }
  for (const oeuvre of oeuvres) {
    if (oeuvre.collectorStatus === 'PAUSED') section(oeuvre.entityTypeId).enPause.push(oeuvre)
    else if (oeuvre.collectorStatus === 'DROPPED') section(oeuvre.entityTypeId).tellesQuelles.push(oeuvre)
  }
  // An exclusion whose work is not in the list (no longer owned nor wished) has nothing to say here.
  for (const exclusion of exclusions) {
    const oeuvre = oeuvres.find((o) => o.entityId === exclusion.entityId)
    if (oeuvre) section(oeuvre.entityTypeId).ecartes.push({ ...exclusion, titre: oeuvre.title })
  }
  return [...sections.values()].sort((a, b) => b.lignes.length - a.lignes.length)
}

/** The key of one element in the choice: "Je les ai" acts element by element. */
export function cleElement(ligne: ToBuyLineDto, element: ToBuyElementDto): string {
  return `${ligne.entityId}:${ligne.kind}:${element.key}`
}

/** "15 tomes", "1 objet": what a section counts, in the words of its type. */
export function compteSection(lignes: ToBuyLineDto[]): string {
  const elements = lignes.flatMap((l) => l.elements)
  const n = elements.length
  const tomes = n > 0 && elements.every((e) => /^Tome \d+$/.test(e.label))
  return `${n} ${tomes ? 'tome' : 'objet'}${n > 1 ? 's' : ''}`
}
