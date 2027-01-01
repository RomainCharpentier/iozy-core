import type { ReactNode } from 'react'
import { formatReleaseDate, RELEASE_DATE_ATTRIBUTE_KEY } from '@/common/lib/releaseDate'
import { creatorFrom } from '@/common/lib/creatorInfo'
import { joueurs } from '@/common/lib/players'

export interface Fait {
  libelle: string
  valeur: ReactNode
  /** A field needs the room of two cards: a console name must not be cut. */
  large?: boolean
}

function texte(valeur: unknown): string | null {
  return typeof valeur === 'string' && valeur.trim() !== '' ? valeur.trim() : null
}

function nombre(valeur: unknown): number | null {
  return typeof valeur === 'number' && valeur > 0 ? valeur : null
}

/**
 * What the work IS, when it has no volumes to show: for a game, these few facts
 * are the page. Only what the source really gave: a fact that is not known
 * has no card, it does not get a dash.
 */
export function faitsDeLOeuvre(code: string | undefined, attributes: Record<string, unknown>): Fait[] {
  const sortie = texte(attributes[RELEASE_DATE_ATTRIBUTE_KEY])
  const duree = nombre(attributes.averageDurationMinutes)
  const editeur = texte(attributes.publisher)
  const studio = texte(attributes.studio)
  // A studio that publishes its own game is one name, said once.
  const unSeulNom = editeur !== null && editeur.toLowerCase() === studio?.toLowerCase()
  const candidats: [string, ReactNode][] =
    code === 'BOARD_GAME'
      ? [
          ['Joueurs', joueurs(attributes)],
          ['Durée', duree ? `${duree} min` : null],
          ['Éditeur', editeur],
          ['Auteur', texte(attributes.designers)],
          ['Année', texte(attributes.yearPublished)],
        ]
      : code === 'VIDEO_GAME'
        ? [
            [unSeulNom ? 'Éditeur et studio' : 'Éditeur', editeur],
            ['Studio', unSeulNom ? null : studio],
            ['Sortie', sortie ? formatReleaseDate(sortie) : null],
          ]
        : [
            ['Auteur', creatorFrom(attributes)],
            ['Éditeur', editeur],
            ['Sortie', sortie ? formatReleaseDate(sortie) : null],
            ['Année', sortie ? null : texte(attributes.yearPublished)],
          ]
  return candidats.filter(([, valeur]) => Boolean(valeur)).map(([libelle, valeur]) => ({ libelle, valeur }))
}

/** How many play a board game, and for how long: said over its title, where a series says its edition. */
export function partieDuJeu(code: string | undefined, attributes: Record<string, unknown>): string[] {
  if (code !== 'BOARD_GAME') return []
  const combien = joueurs(attributes)
  const duree = nombre(attributes.averageDurationMinutes)
  return [combien ? `${combien} joueurs` : '', duree ? `${duree} min` : ''].filter(Boolean)
}
