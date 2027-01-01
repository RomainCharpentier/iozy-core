import { expect, it } from 'vitest'
import { parseChecklist } from './checklist'

it('reads the columns by their name, or by what they hold', () => {
  const marianne = { title: 'Marianne; verte', number: 1, year: '2024', code: '3384442032803', imageUrl: 'https://x.fr/1.jpg' }
  expect(parseChecklist('Numéro;Titre;Année;Code;Image\n1;"Marianne; verte";2024;3384442032803;https://x.fr/1.jpg')).toEqual([marianne])
  expect(parseChecklist('"Marianne; verte"\t1\t2024\t3384442032803\thttps://x.fr/1.jpg')).toEqual([marianne])
  expect(parseChecklist('titre,numéro\nFève,3')).toEqual([{ title: 'Fève', number: 3 }])
})

it('makes the numbered elements of a total', () => {
  expect(parseChecklist('3')).toEqual([{ number: 1 }, { number: 2 }, { number: 3 }])
  expect(parseChecklist('10-12')).toEqual([{ number: 10 }, { number: 11 }, { number: 12 }])
})

it('keeps a plain line as a name', () => {
  expect(parseChecklist('2 francs, rouge\n\n4. Semeuse\n')).toEqual([{ title: '2 francs, rouge' }, { number: 4, title: 'Semeuse' }])
  expect(parseChecklist('')).toEqual([])
})
