import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Checks WCAG AA (4.5:1, and 3:1 for non-text) on the pairs of the charter itself,
 * in both themes, from src/common/theme/charte/tokens.json. Lists each pair under
 * its threshold and fails (exit code 1). It came with the charter when the IozyKit
 * package was folded into this app; scripts/check-contrast.mjs then checks the pairs
 * the app makes under its own names.
 *
 * Four groups of pairs, because these are the mistakes people make:
 * - a text on the THREE backgrounds of the theme (not only the most contrasted);
 * - an ink ON its fill (primary button, solid badge);
 * - a state text on its tint, itself laid on each background;
 * - the border of a field and the focus ring on each background (3:1).
 */
const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const { themes } = JSON.parse(readFileSync(join(racine, 'src/common/theme/charte/tokens.json'), 'utf8'))

const SEUIL = 4.5
const FONDS = ['bg', 'surface', 'surface2']
const TEXTES = ['text', 'text-dim', 'text-muted', 'text-faint', 'accent-text', 'danger-text', 'ok', 'warn', 'info']
const ENCRES = [
  ['accent-ink', 'accent'],
  ['ok-ink', 'ok'],
  ['warn-ink', 'warn'],
  ['danger-ink', 'danger'],
]
const TEINTES = [
  ['accent-text', 'accent-tint'],
  ['ok', 'ok-tint'],
  ['warn', 'warn-tint'],
  ['danger-text', 'danger-tint'],
]

/**
 * For non-text, WCAG 1.4.11 asks 3:1: the border of a field and the focus ring
 * must show on each background. A translucent role is first laid on the
 * background, then compared with that same background.
 */
const SEUIL_NON_TEXTE = 3
const NON_TEXTES = ['accent', 'field-border']

/**
 * The glass and the full-frame backdrop. Under the glass there is no theme
 * background any more but a blurred cover, unknown in advance: take the two
 * worst, a black cover and a white cover. Each goes through the backdrop filter
 * (`backdrop-brightness`), then the veil (`backdrop-veil`), then the glass
 * itself when there is one. The text must hold on the three layers:
 * - right on the veiled backdrop: every text of the theme;
 * - on the light glass (bar, pills): the text and the secondary text;
 * - on the strong glass (panels, cards): every text, plus the accent as text.
 */
const PIRES_JAQUETTES = [
  ['black', { r: 0, g: 0, b: 0, a: 1 }],
  ['white', { r: 255, g: 255, b: 255, a: 1 }],
]
const COUCHES_VERRE = [
  [null, ['text', 'text-dim', 'text-muted', 'text-faint']],
  ['glass-surface', ['text', 'text-dim']],
  ['glass-surface-strong', ['text', 'text-dim', 'text-muted', 'text-faint', 'accent-text']],
]

function parse(couleur) {
  const hex = couleur.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return { r: n >> 16, g: (n >> 8) & 255, b: n & 255, a: 1 }
  }
  const rgba = couleur.match(/^rgba?\(([^)]+)\)$/)
  if (rgba) {
    const [r, g, b, a = 1] = rgba[1].split(',').map(Number)
    return { r, g, b, a }
  }
  throw new Error(`Unreadable colour: ${couleur}`)
}

/** Lays a translucent colour on an opaque background. */
const poser = (dessus, dessous) => ({
  r: dessus.r * dessus.a + dessous.r * (1 - dessus.a),
  g: dessus.g * dessus.a + dessous.g * (1 - dessus.a),
  b: dessus.b * dessus.a + dessous.b * (1 - dessus.a),
  a: 1,
})

function luminance({ r, g, b }) {
  const f = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

function contraste(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

let echecs = 0
let paires = 0

function verifier(theme, libelle, texte, fond, seuil = SEUIL) {
  paires++
  const ratio = contraste(texte, fond)
  if (ratio < seuil) {
    echecs++
    console.log(`  ✗ ${theme} · ${libelle}: ${ratio.toFixed(2)}:1 (expected ${seuil}:1)`)
  }
}

for (const [nom, t] of Object.entries(themes)) {
  const c = (role) => parse(t[role])
  for (const texte of TEXTES) {
    for (const fond of FONDS) verifier(nom, `${texte} on ${fond}`, c(texte), c(fond))
  }
  for (const [encre, aplat] of ENCRES) verifier(nom, `${encre} on ${aplat}`, c(encre), c(aplat))
  for (const [texte, teinte] of TEINTES) {
    for (const fond of FONDS) {
      verifier(nom, `${texte} on ${teinte} laid on ${fond}`, c(texte), poser(c(teinte), c(fond)))
    }
  }
  for (const role of NON_TEXTES) {
    for (const fond of FONDS) {
      verifier(nom, `${role} on ${fond}`, poser(c(role), c(fond)), c(fond), SEUIL_NON_TEXTE)
    }
  }
  const eclat = Number(t['backdrop-brightness'])
  for (const [jaquette, pixel] of PIRES_JAQUETTES) {
    const filtre = { r: Math.min(255, pixel.r * eclat), g: Math.min(255, pixel.g * eclat), b: Math.min(255, pixel.b * eclat), a: 1 }
    const voile = poser(c('backdrop-veil'), filtre)
    for (const [verre, textes] of COUCHES_VERRE) {
      const fond = verre ? poser(c(verre), voile) : voile
      const ou = verre ? `${verre} on veiled ${jaquette} cover` : `veiled ${jaquette} cover`
      for (const texte of textes) verifier(nom, `${texte} on ${ou}`, c(texte), fond)
    }
  }
}

if (echecs > 0) {
  console.log(`\n${echecs} charter pair(s) under their threshold, out of ${paires}.`)
  process.exit(1)
}
console.log(
  `${paires} charter pairs pass in both themes (text >= ${SEUIL}:1, border and focus >= ${SEUIL_NON_TEXTE}:1).`,
)
