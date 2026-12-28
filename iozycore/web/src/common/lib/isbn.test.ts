import { expect, it } from 'vitest'
import { toEan13 } from './isbn'

it.each([
  ['2723488527', '9782723488525'],
  ['2-7234-8852-7', '9782723488525'],
  ['080442957X', '9780804429573'],
  // A typing mistake never becomes the valid number of another book.
  ['2723488528', '2723488528'],
  ['9782723488525', '9782723488525'],
  ['045496590445', '045496590445'],
])('reads %s as %s', (typed, read) => {
  expect(toEan13(typed)).toBe(read)
})
