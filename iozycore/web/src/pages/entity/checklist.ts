import type { ChecklistItem } from '@/common/api/entities'

const COLUMNS: [keyof ChecklistItem, RegExp][] = [
  ['title', /^(titre|nom|title|name)$/],
  ['number', /^(numero|no|n|number)$/],
  ['year', /^(annee|date|year)$/],
  ['code', /^(code|ean|isbn|code barres|barcode)$/],
  ['imageUrl', /^(image|photo|url|jaquette)$/],
]

const MAX_RANGE = 2000

function key(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f°]/g, '')
    .toLowerCase()
    .replace(/[-_.\s]+/g, ' ')
    .trim()
}

function columnOf(header: string): keyof ChecklistItem | undefined {
  return COLUMNS.find(([, name]) => name.test(key(header)))?.[0]
}

/** What a cell is, by its shape: an address, a barcode, a year, a number, else a name. */
function guess(cell: string): keyof ChecklistItem {
  if (/^https?:\/\//i.test(cell)) return 'imageUrl'
  if (/^[\d\s-]{8,17}X?$/i.test(cell) && cell.replace(/\D/g, '').length >= 8) return 'code'
  if (/^(1[5-9]|20)\d\d$/.test(cell)) return 'year'
  return /^(n°\s*)?\d{1,4}$/i.test(cell) ? 'number' : 'title'
}

function put(item: ChecklistItem, column: keyof ChecklistItem, cell: string) {
  if (column === 'number') {
    const number = Number(/\d+/.exec(cell)?.[0])
    if (number > 0) item.number = number
  } else if (item[column] === undefined) item[column] = cell
}

function range(from: number, to: number): ChecklistItem[] {
  return to < from || to - from >= MAX_RANGE ? [] : Array.from({ length: to - from + 1 }, (_, i) => ({ number: from + i }))
}

/**
 * The elements of a pasted list or of a spreadsheet saved as text. One line is one element; "1-30", or a
 * number alone, is that many numbered ones. With a line of headers the columns are read by their name,
 * without it by the shape of what they hold.
 */
export function parseChecklist(text: string): ChecklistItem[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  if (lines.length === 1 && /^\d{1,4}$/.test(lines[0])) return range(1, Number(lines[0]))
  const first = lines[0] ?? ''
  const headed = ['\t', ';', ','].find((mark) => first.includes(mark) && first.split(mark).every((cell) => columnOf(unquote(cell))))
  const separator = headed ?? ['\t', ';'].find((mark) => lines.some((line) => line.includes(mark)))
  const headers = headed ? first.split(headed).map((cell) => columnOf(unquote(cell))) : null
  return lines.slice(headers ? 1 : 0).flatMap((line) => {
    const many = /^(\d{1,4})\s*(?:-|à)\s*(\d{1,4})$/.exec(line)
    if (many) return range(Number(many[1]), Number(many[2]))
    const item: ChecklistItem = {}
    if (separator) {
      split(line, separator).forEach((cell, i) => {
        const column = headers ? headers[i] : guess(cell)
        if (cell && column) put(item, column, cell)
      })
    } else {
      const numbered = /^(\d{1,4})\s*[.)]\s+(.+)$/.exec(line)
      if (numbered) Object.assign(item, { number: Number(numbered[1]), title: numbered[2] })
      else put(item, guess(line), line)
    }
    return item.title || item.number ? [item] : []
  })
}

function unquote(cell: string): string {
  return cell.trim().replace(/^"|"$/g, '').replace(/""/g, '"').trim()
}

/** A spreadsheet writes "a;b" between quotes when a cell holds the separator. */
function split(line: string, separator: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (const char of line) {
    if (char === '"') quoted = !quoted
    if (char === separator && !quoted) {
      cells.push(unquote(cell))
      cell = ''
    } else cell += char
  }
  return [...cells, unquote(cell)]
}
