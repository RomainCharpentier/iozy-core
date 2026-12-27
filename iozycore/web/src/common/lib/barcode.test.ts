import { expect, it } from 'vitest'
import { readBarcode } from './barcode'

it('reads a barcode, dashes and spaces aside', () => {
  expect(readBarcode('978-2-7234-8852-5')).toBe('9782723488525')
  expect(readBarcode('2-7234-8852-x')).toBe('272348852X')
  expect(readBarcode('9638 5074')).toBe('96385074')
})

it('leaves a title made of years alone', () => {
  expect(readBarcode('1914-1918')).toBeNull()
  expect(readBarcode('1939-1945')).toBeNull()
  expect(readBarcode('2048')).toBeNull()
})
