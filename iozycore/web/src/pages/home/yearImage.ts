import type { YearlyRecapDto, YearWorkDto } from '@/common/types/api'
import { rowsOf } from './formes'

const WIDTH = 1080
const HEIGHT = 1350
const MARGIN = 56
const GAP = 10
const TOP = 470
/** More would be stamps, and one request each. */
const MAX_COVERS = 80

/** The year as one picture to keep or to send. The covers come through the server: a canvas refuses those of other hosts. */
export async function yearImage(recap: YearlyRecapDto, ratio: (work: YearWorkDto) => number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) throw new Error('ce navigateur ne sait pas la dessiner')
  const style = getComputedStyle(document.documentElement)
  const color = (name: string) => style.getPropertyValue(`--iozy-${name}`).trim()
  await Promise.all([document.fonts.load('700 40px "Space Grotesk"'), document.fonts.load('400 30px Inter')])

  const width = WIDTH - 2 * MARGIN
  const height = HEIGHT - TOP - MARGIN
  const works = recap.works.slice(0, MAX_COVERS)
  const covers = await Promise.all(works.map((work) => loadCover(work.coverImageUrl)))
  const rows = rowsOf(
    works.map((work, i) => ({ work, cover: covers[i] })),
    (item) => ratio(item.work),
    height / width,
  )
  const heights = rows.map((row) => (width - GAP * (row.length - 1)) / row.reduce((sum, item) => sum + ratio(item.work), 0))
  const gaps = GAP * (rows.length - 1)
  const natural = heights.reduce((a, b) => a + b, 0)
  // The rows fill the height: covers are cropped a little. Too few of them make a shorter picture, not an empty one.
  const stretch = Math.min(1.1, (height - gaps) / natural)

  // Setting the size clears the canvas and its font: before any drawing.
  canvas.width = WIDTH
  canvas.height = Math.round(TOP + natural * stretch + gaps + MARGIN)
  c.fillStyle = color('bg')
  c.fillRect(0, 0, WIDTH, canvas.height)
  c.fillStyle = color('text')
  c.font = '700 300px "Space Grotesk"'
  c.fillText(String(recap.year), MARGIN - 14, 268)
  let x = MARGIN
  for (const [figure, word] of yearFigures(recap)) {
    c.fillStyle = color('text')
    c.font = '700 68px "Space Grotesk"'
    c.fillText(figure, x, 372)
    const wide = c.measureText(figure).width
    c.fillStyle = color('text-dim')
    c.font = '400 26px Inter'
    c.fillText(word, x, 412)
    x += Math.max(wide, c.measureText(word).width) + 56
  }

  let y = TOP
  rows.forEach((row, r) => {
    let left = MARGIN
    const h = heights[r] * stretch
    for (const { work, cover } of row) {
      const w = heights[r] * ratio(work)
      c.save()
      c.beginPath()
      c.roundRect(left, y, w, h, 10)
      c.clip()
      c.fillStyle = color('surface2')
      c.fillRect(left, y, w, h)
      if (cover) {
        const scale = Math.max(w / cover.naturalWidth, h / cover.naturalHeight)
        const [cw, ch] = [cover.naturalWidth * scale, cover.naturalHeight * scale]
        c.drawImage(cover, left + (w - cw) / 2, y + (h - ch) / 2, cw, ch)
      } else {
        c.fillStyle = color('text')
        c.font = '600 20px Inter'
        c.fillText(work.title, left + 10, y + h - 14, w - 20)
      }
      c.restore()
      left += w + GAP
    }
    y += h + GAP
  })
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('ce navigateur ne sait pas l’enregistrer'))), 'image/jpeg', 0.92),
  )
}

/** The figures of the year, each with its word. An average nobody gave is absent, not zero. */
export function yearFigures(recap: YearlyRecapDto): [figure: string, word: string][] {
  const figures: [string, string][] = [
    [String(recap.acquisitionsCount), recap.acquisitionsCount > 1 ? 'objets arrivés' : 'objet arrivé'],
    [String(recap.seriesStartedCount), recap.seriesStartedCount > 1 ? 'nouveaux titres' : 'nouveau titre'],
  ]
  if (recap.averageRating != null)
    figures.push([
      `★ ${recap.averageRating.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`,
      recap.ratedCount > 1 ? `de moyenne, sur ${recap.ratedCount} titres notés` : 'pour un titre noté',
    ])
  return figures
}

function loadCover(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = url.startsWith('/') ? url : `/api/covers/image?url=${encodeURIComponent(url)}`
  })
}
