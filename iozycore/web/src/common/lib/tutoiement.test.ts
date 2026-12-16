/**
 * <b>The app says "tu", everywhere.</b> A "vous" slipped into a hint ("puis
 * vous confirmez") on a screen that says "tu" two lines above: nothing breaks,
 * the voice just changes. The only "vous" allowed is in a message written FOR
 * someone else (the offer sent to a seller).
 */
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** Written to a third party, not to the person using the app. */
const ADRESSE_A_UN_TIERS = /seriez-vous/

/**
 * One word per idea, and no database word on screen (lot 379). The word to use:
 * envie, classement, catégorie, œuvre, élément, exemplaire, nom, annonce.
 */
const BANNED =
  /\b(ownerships?|wishlist|tier lists?|entity|entités?|variants?|labels?)\b|\b(gérer les|nouveau|types de) (type|collection)s?\b|évaluer (une annonce|ce lot)|dans mes envies|\b(choisissez|réessayez|vérifiez|veuillez)\b/i

/** What can be read on screen: text between tags, and strings that are a sentence or start like a label. */
function shownTexts(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const texts: string[] = []
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node)) return
    if (ts.isJsxText(node)) texts.push(node.text)
    else if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
      if (/\s|^[A-ZÀ-Ÿ]/.test(node.text)) texts.push(node.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return texts
}

describe('the voice of the app', () => {
  it('never says "vous" to the person using it', () => {
    const fautes: string[] = []
    for (const [fichier, texte] of Object.entries(sources)) {
      texte.split('\n').forEach((ligne, i) => {
        const nette = ligne.trim()
        if (nette.startsWith('//') || nette.startsWith('*') || nette.startsWith('/*') || nette.startsWith('{/*')) return
        if (ADRESSE_A_UN_TIERS.test(ligne)) return
        if (/\b(vous|votre|vos)\b/i.test(ligne)) fautes.push(`${fichier}:${i + 1}: ${nette}`)
      })
    }

    expect(fautes).toEqual([])
  })

  it('shows one word per idea, and none of the database', () => {
    const found = Object.entries(sources).flatMap(([path, source]) =>
      shownTexts(path, source).filter((text) => BANNED.test(text)).map((text) => `${path}: ${text.trim().replace(/\s+/g, ' ')}`),
    )
    expect(found).toEqual([])
  })
})
