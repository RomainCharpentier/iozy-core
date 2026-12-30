import type { PitchDto } from '@/common/api/home'
import { consolesDeLOeuvre, nomDeConsole } from '@/common/lib/consoles'
import { indicesDe } from '@/common/lib/indicesOeuvre'
import { libelleStatutSerie } from '@/common/lib/seriesInfo'
import { collecteParTome } from '@/common/lib/typeDeCollection'
import type { EntityTypeDto } from '@/common/types/api'

const SERIES: Record<string, string> = {
  Terminée: 'Série finie',
  'En cours': 'Série en cours',
  'Parution en pause': 'Série en pause',
  Arrêtée: 'Série arrêtée',
  'À paraître': 'À paraître',
}

/** What helps to say yes or no, a few words each. What nobody knows is left out. */
export function factsOf(attributes: Record<string, unknown>, type: EntityTypeDto | undefined, pitch: PitchDto | null): string[] {
  const inVolumes = collecteParTome(type?.code)
  const volumes = inVolumes ? indicesDe(attributes).totalVolumes : undefined
  const status = inVolumes ? libelleStatutSerie(attributes.seriesStatus) : null
  return [
    pitch?.genre,
    volumes && `${volumes} ${volumes > 1 ? 'tomes' : 'tome'}`,
    status && SERIES[status],
    pitch?.mode,
    consoles(attributes),
  ].filter((fact): fact is string => !!fact)
}

function consoles(attributes: Record<string, unknown>): string | null {
  const names = consolesDeLOeuvre(attributes).map(nomDeConsole)
  if (names.length <= 3) return names.join(', ') || null
  return names.includes('PC') ? 'PC et consoles' : `${names.length} consoles`
}
