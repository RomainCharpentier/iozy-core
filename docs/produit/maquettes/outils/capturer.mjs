// Takes pictures of the mockups, for the board and for review.
//   node docs/produit/maquettes/outils/capturer.mjs            every picture of kit/planches.js
//   node docs/produit/maquettes/outils/capturer.mjs accueil    only the pictures whose name contains "accueil"
//   node docs/produit/maquettes/outils/capturer.mjs --url "haute-fidelite/accueil.html?etat=volet" --format mobile --nom essai
// Pictures go to captures/ (ignored by git: they show covers). Needs `npm install` done in
// iozycore/web (Playwright comes from there) and the covers cache (see couvertures/LISEZMOI.md).
import { createRequire } from 'node:module'
import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const mock = join(here, '..')
const web = join(mock, '..', '..', '..', 'iozycore', 'web')
const { chromium } = createRequire(join(web, 'package.json'))('playwright')
const out = join(mock, 'captures')
mkdirSync(out, { recursive: true })

const FORMATS = {
  bureau: { width: 1440, height: 900 },
  large: { width: 2000, height: 1100 },
  tablette: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
}

const args = process.argv.slice(2)
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
let shots
if (opt('--url')) {
  shots = [{ nom: opt('--nom') || 'essai', url: opt('--url'), format: opt('--format') || 'bureau', page: args.includes('--page') }]
} else {
  const window = {}
  new Function('window', readFileSync(join(mock, 'kit', 'planches.js'), 'utf8'))(window)
  shots = window.IOZY_PLANCHES.flatMap((d) => d.planches).filter((s) => !args[0] || s.nom.includes(args[0]))
}

const browser = await chromium.launch()
const contexts = {}
let failed = 0
for (const s of shots) {
  const format = s.format || 'bureau'
  if (!existsSync(join(mock, s.url.split('?')[0]))) {
    failed++
    console.log('!! ' + s.nom + '  page missing: ' + s.url.split('?')[0])
    continue
  }
  const mobile = format === 'mobile'
  contexts[format] ||= await browser.newContext({ viewport: FORMATS[format], deviceScaleFactor: 1, locale: 'fr-FR', isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  const page = await contexts[format].newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  // "nu" hides the tools of the mockup, "fige" keeps a toast on screen
  const target = pathToFileURL(join(mock, s.url.split('?')[0])).href + '?' + [s.url.split('?')[1], 'nu=1', 'fige=1'].filter(Boolean).join('&')
  await page.goto(target)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r }))))
  })
  if (s.defile) await page.evaluate((y) => window.scrollTo(0, y), s.defile)
  // A whole page: the viewport takes the height of the page, so that what is fixed (the action bar,
  // the capsule of the phone) sits at the bottom of the picture and not in the middle of it.
  if (s.page) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight)
    await page.setViewportSize({ width: FORMATS[format].width, height: Math.min(Math.max(h, FORMATS[format].height), 8000) })
  }
  await page.waitForTimeout(900) // the tones fade in 0.7 s
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.naturalWidth === 0).length)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  await page.screenshot({ path: join(out, s.nom + '.jpg'), type: 'jpeg', quality: 88, fullPage: !!s.page })
  await page.close()
  const flags = [broken ? `${broken} image(s) missing` : '', overflow ? 'OVERFLOWS sideways' : '', ...errors.map((e) => 'ERROR ' + e.slice(0, 140))].filter(Boolean)
  if (flags.length) failed++
  console.log((flags.length ? '!! ' : 'ok ') + s.nom + (flags.length ? '  ' + flags.join(' · ') : ''))
}
await browser.close()
console.log(`${shots.length} picture(s), ${failed} with a problem`)
process.exit(failed ? 1 : 0)
