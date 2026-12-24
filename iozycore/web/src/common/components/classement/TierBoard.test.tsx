/** A cover on the board keeps its own shape: a square box is not cut into a book. */
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TierBoard } from './TierBoard'

it('gives a tile the shape of its cover', () => {
  render(
    <TierBoard
      ranked={{}}
      unranked={[{ entityId: 'w', title: 'Wingspan', coverImageUrl: 'https://covers.test/w.jpg', rank: null }]}
      activeRanks={['S']}
      onSelectEntry={vi.fn()}
      onDropEntry={vi.fn()}
    />,
  )
  const tile = screen.getByRole('button', { name: 'Wingspan, non classée' })
  const image = tile.querySelector('img')!
  Object.defineProperties(image, { naturalWidth: { value: 500 }, naturalHeight: { value: 500 } })
  fireEvent.load(image)
  expect(tile.style.aspectRatio).toMatch(/^1( \/ 1)?$/)
})
