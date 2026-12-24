import { deflateSync, inflateSync } from 'node:zlib'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Makes the IozyCore brand: favicons, home screen icons and the manifest.
 *
 * ## One source, every size
 * The drawing is a brush-calligraphy "IC" (a vertical stroke inside a sweeping
 * C). It lives in `scripts/icon-source.png`: one flat shape on a flat tile, 1024px,
 * drawn once and never edited by hand. Every icon below is that image, shrunk.
 * Change the drawing: replace the PNG. Change the color: change ACCENT.
 *
 * The source is two flat colors, so it is recolored on the fly: the amount of
 * "ink" in a pixel decides how far it sits between the tile color and the ink color.
 *
 * ## Why no favicon.svg
 * The brush strokes have no simple geometry, so there is no honest SVG. A PNG at
 * 16 and 32px is shrunk from the large image with an area average: that is the
 * sharpest a favicon can be here. The tile color reads well on light and dark tabs.
 *
 * ## Zero dependency
 * Same choice as check-contrast.mjs: `zlib` is enough to read and write a PNG.
 *
 * Usage: `npm run icons`
 */

// ============================================ Colors

/** Tile color. Keep it equal to the accent of the charter once the charter changes. */
const ACCENT = [0x0d, 0x94, 0x88] //  #0d9488
const ENCRE = [0xff, 0xff, 0xff] //   #ffffff

// In the source PNG: green channel of the tile and of the ink. The ink amount of
// a pixel is where its green channel sits between the two.
const SOURCE_TUILE_G = 88
const SOURCE_ENCRE_G = 246

// ============================================ Reading the source PNG

function lirePng(buf) {
  let p = 8
  let w = 0
  let h = 0
  const idat = []
  while (p < buf.length) {
    const len = buf.readUInt32BE(p)
    const type = buf.toString('ascii', p + 4, p + 8)
    const donnees = buf.subarray(p + 8, p + 8 + len)
    if (type === 'IHDR') {
      w = donnees.readUInt32BE(0)
      h = donnees.readUInt32BE(4)
      // 8 bits, RGBA, not interlaced: what the source is. Anything else must fail loudly.
      if (donnees[8] !== 8 || donnees[9] !== 6 || donnees[12] !== 0) {
        throw new Error('icon-source.png must be 8-bit RGBA, not interlaced')
      }
    }
    if (type === 'IDAT') idat.push(donnees)
    p += 12 + len
  }
  const brut = inflateSync(Buffer.concat(idat))
  const stride = w * 4
  const px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const filtre = brut[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const v = brut[y * (stride + 1) + 1 + x]
      const a = x >= 4 ? px[y * stride + x - 4] : 0
      const b = y > 0 ? px[(y - 1) * stride + x] : 0
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0
      let pred = 0
      if (filtre === 1) pred = a
      else if (filtre === 2) pred = b
      else if (filtre === 3) pred = (a + b) >> 1
      else if (filtre === 4) {
        const pp = a + b - c
        const pa = Math.abs(pp - a)
        const pb = Math.abs(pp - b)
        const pc = Math.abs(pp - c)
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      px[y * stride + x] = (v + pred) & 255
    }
  }
  return { w, h, px }
}

const dossier = dirname(fileURLToPath(import.meta.url))
const source = lirePng(readFileSync(join(dossier, 'icon-source.png')))

/** The source in the colors above: RGBA, the tile corners stay transparent. */
const dessin = (() => {
  const px = new Uint8Array(source.px.length)
  for (let i = 0; i < px.length; i += 4) {
    const encre = Math.min(1, Math.max(0, (source.px[i + 1] - SOURCE_TUILE_G) / (SOURCE_ENCRE_G - SOURCE_TUILE_G)))
    for (let c = 0; c < 3; c++) px[i + c] = Math.round(ACCENT[c] + (ENCRE[c] - ACCENT[c]) * encre)
    px[i + 3] = source.px[i + 3]
  }
  return px
})()

/**
 * The strokes alone, white on transparent, without the tile: the in-page logo
 * uses it as a CSS mask, in the ink of the theme (see Logo.tsx). Cut to the
 * smallest square around the strokes, so the symbol fills the box it is given.
 */
const trait = (() => {
  const plein = new Uint8Array(source.px.length)
  let [x0, y0, x1, y1] = [source.w, source.h, 0, 0]
  for (let i = 0; i < plein.length; i += 4) {
    const encre = Math.min(1, Math.max(0, (source.px[i + 1] - SOURCE_TUILE_G) / (SOURCE_ENCRE_G - SOURCE_TUILE_G)))
    plein[i] = plein[i + 1] = plein[i + 2] = 255
    plein[i + 3] = Math.round(source.px[i + 3] * encre)
    if (plein[i + 3] > 127) {
      const x = (i / 4) % source.w
      const y = Math.floor(i / 4 / source.w)
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  const cote = Math.max(x1 - x0, y1 - y0) + 1
  const cx = Math.round((x0 + x1 - cote) / 2)
  const cy = Math.round((y0 + y1 - cote) / 2)
  const px = new Uint8Array(cote * cote * 4)
  for (let y = 0; y < cote; y++) {
    for (let x = 0; x < cote; x++) {
      const sx = cx + x
      const sy = cy + y
      if (sx < 0 || sy < 0 || sx >= source.w || sy >= source.h) continue
      const i = (sy * source.w + sx) * 4
      px.set(plein.subarray(i, i + 4), (y * cote + x) * 4)
    }
  }
  return { w: cote, h: cote, px }
})()

// ============================================ Shrinking

/**
 * Area average of the source into a `taille` x `taille` square, premultiplied
 * by alpha so the transparent corners do not darken the edges.
 *
 * - `plein`: opaque, the corners are filled with the tile color. iOS and the
 *   Android launchers do their own rounding, and a transparent corner would
 *   show as black.
 * - `zone`: share of the square the drawing takes. Below 1, the drawing is
 *   brought to the center and the tile color fills the whole square. This is
 *   the "maskable" icon: a launcher may cut a circle, and only the central
 *   80% is guaranteed to survive.
 */
function reduire(taille, { plein = false, zone = 1 } = {}, { w, h, px: image } = { w: source.w, h: source.h, px: dessin }) {
  const pas = w / (taille * zone)
  const origine = w / 2 - (taille / 2) * pas
  const sortie = new Uint8Array(taille * taille * 4)
  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      let n = 0
      const y0 = Math.floor(origine + y * pas)
      const y1 = Math.max(y0 + 1, Math.floor(origine + (y + 1) * pas))
      const x0 = Math.floor(origine + x * pas)
      const x1 = Math.max(x0 + 1, Math.floor(origine + (x + 1) * pas))
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          n++
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) {
            // Outside the drawing: only happens when `zone` < 1, and the tile color fills it.
            r += ACCENT[0]
            g += ACCENT[1]
            b += ACCENT[2]
            a += 1
            continue
          }
          const i = (yy * w + xx) * 4
          const al = image[i + 3] / 255
          r += image[i] * al
          g += image[i + 1] * al
          b += image[i + 2] * al
          a += al
        }
      }
      const o = (y * taille + x) * 4
      let al = a / n
      let rr = r / n
      let gg = g / n
      let bb = b / n
      if (plein) {
        rr += ACCENT[0] * (1 - al)
        gg += ACCENT[1] * (1 - al)
        bb += ACCENT[2] * (1 - al)
        al = 1
      } else if (al > 0) {
        rr /= al
        gg /= al
        bb /= al
      }
      sortie[o] = Math.round(rr)
      sortie[o + 1] = Math.round(gg)
      sortie[o + 2] = Math.round(bb)
      sortie[o + 3] = Math.round(al * 255)
    }
  }
  return sortie
}

// ============================================ Writing a PNG

const TABLE_CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const octet of buf) c = TABLE_CRC[(c ^ octet) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function bloc(type, donnees) {
  const entete = Buffer.alloc(8)
  entete.writeUInt32BE(donnees.length, 0)
  entete.write(type, 4, 'ascii')
  const somme = Buffer.alloc(4)
  somme.writeUInt32BE(crc32(Buffer.concat([entete.subarray(4), donnees])), 0)
  return Buffer.concat([entete, donnees, somme])
}

function png(taille, options, image) {
  const px = reduire(taille, options, image)
  const octets = Buffer.alloc(taille * (taille * 4 + 1))
  for (let y = 0; y < taille; y++) {
    octets[y * (taille * 4 + 1)] = 0 // filter "None"
    Buffer.from(px.buffer, y * taille * 4, taille * 4).copy(octets, y * (taille * 4 + 1) + 1)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(taille, 0)
  ihdr.writeUInt32BE(taille, 4)
  ihdr[8] = 8 // 8 bits per channel
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', ihdr),
    bloc('IDAT', deflateSync(octets, { level: 9 })),
    bloc('IEND', Buffer.alloc(0)),
  ])
}

// ============================================ The manifest

/**
 * The manifest comes from HERE, with the icons it declares.
 *
 * A promised and missing icon does not make the app less pretty: it makes it
 * **not installable**, with no error message anywhere - the browser simply
 * removes the prompt. The two files must therefore be born from the same
 * gesture.
 *
 * `background_color` and `theme_color` reuse the dark theme background
 * (`--color-background`, see index.css): it is the default theme of the app,
 * and these two colors dress the startup screen and the system bar BEFORE a
 * single line of CSS is loaded.
 */
const FOND_SOMBRE = '#16120f'

function manifeste(icones) {
  return {
    name: 'IozyCore',
    // What fits under a home screen icon, where space is limited.
    short_name: 'IozyCore',
    description: 'Ta collection, ce qu’il te manque, et ce que vaut une annonce.',
    lang: 'fr',
    dir: 'ltr',
    // Relative to the manifest itself: it holds whatever path the app is
    // built for.
    start_url: './',
    scope: './',
    // "standalone" and not "fullscreen": the app keeps the phone status bar
    // (time, battery, network) - it is opened at a flea market, where we need
    // to know what time it is.
    display: 'standalone',
    orientation: 'portrait',
    background_color: FOND_SOMBRE,
    theme_color: FOND_SOMBRE,
    icons: icones,
    shortcuts: [
      { name: 'Scanner', url: './scan' },
      { name: 'À acheter', url: './to-buy' },
      { name: 'Analyser une annonce', url: './purchase-analysis' },
    ],
    // Read by prefillFromShare (pages/purchase-analysis/listingPrefill.ts).
    share_target: {
      action: './purchase-analysis',
      method: 'GET',
      params: { title: 'title', text: 'text', url: 'url' },
    },
  }
}

// ============================================ Writing

const racine = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
mkdirSync(racine, { recursive: true })

// Browser tab: the tile with its rounded corners, at the two sizes a tab uses.
writeFileSync(join(racine, 'favicon-16.png'), png(16))
writeFileSync(join(racine, 'favicon-32.png'), png(32))
// 180: the size requested by iOS for the home screen. Opaque, iOS rounds it itself.
writeFileSync(join(racine, 'apple-touch-icon.png'), png(180, { plein: true }))
// The logo in the page: up to 128px shown (the sign-in screen), 256 for a 2x screen.
writeFileSync(join(racine, 'brand-mark.png'), png(256, {}, trait))

/**
 * 192 and 512 are the two sizes a browser requires to offer the
 * installation; the maskable 512 is the one that Android launchers cut.
 * The drawing takes 78% of the maskable one: its corners are the farthest
 * points, and they must stay inside the central 80% disc.
 */
const ICONES = [
  { fichier: 'icon-192.png', taille: 192, purpose: 'any' },
  { fichier: 'icon-512.png', taille: 512, purpose: 'any' },
  { fichier: 'icon-512-maskable.png', taille: 512, purpose: 'maskable', options: { plein: true, zone: 0.78 } },
]

for (const icone of ICONES) {
  writeFileSync(join(racine, icone.fichier), png(icone.taille, icone.options))
}

writeFileSync(
  join(racine, 'manifest.webmanifest'),
  JSON.stringify(
    manifeste(
      ICONES.map((i) => ({
        src: i.fichier,
        sizes: `${i.taille}x${i.taille}`,
        type: 'image/png',
        purpose: i.purpose,
      })),
    ),
    null,
    2,
  ) + '\n',
)

console.log(
  ['favicon-16.png', 'favicon-32.png', 'apple-touch-icon.png (180)', ...ICONES.map((i) => `${i.fichier} (${i.taille})`), 'manifest.webmanifest']
    .join(', ') + ' written to public/',
)
