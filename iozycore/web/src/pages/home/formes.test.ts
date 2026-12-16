import { expect, it } from 'vitest'
import { ratioOf, rowsOf, yearToReview } from './formes'

it('reads the width of a cover from its shape', () => {
  expect(ratioOf('aspect-[2/3]')).toBeCloseTo(0.667, 2)
  expect(ratioOf('aspect-square')).toBe(1)
})

it('cuts a wall in rows of about the same width, keeps the order, and loses nothing', () => {
  const covers = [0.67, 0.67, 0.67, 1, 1, 0.75, 0.67, 1, 0.67, 0.67, 1, 0.75]
  const rows = rowsOf(covers, (r) => r, 1, 0.25)
  expect(rows.flat()).toEqual(covers)
  expect(rows.length).toBe(2)
  const widths = rows.map((row) => row.reduce((a, b) => a + b))
  expect(Math.max(...widths) / Math.min(...widths)).toBeLessThan(1.3)
})

it('makes smaller rows, not a longer wall, when the year was busy', () => {
  const rows = rowsOf(Array<number>(400).fill(2 / 3), (r) => r, 1, 0.25)
  const height = rows.reduce((sum, row) => sum + 1 / (row.length * (2 / 3)), 0)
  expect(height).toBeLessThan(1.15)
  expect(rowsOf([], () => 1, 1)).toEqual([])
  expect(rowsOf([1], (r) => r, 1, 0.25)).toEqual([[1]])
})

it('looks back on the year from December to mid-January', () => {
  expect(yearToReview(new Date(2026, 10, 30))).toBeNull()
  expect(yearToReview(new Date(2026, 11, 1))).toBe(2026)
  expect(yearToReview(new Date(2027, 0, 15))).toBe(2026)
  expect(yearToReview(new Date(2027, 0, 16))).toBeNull()
})
