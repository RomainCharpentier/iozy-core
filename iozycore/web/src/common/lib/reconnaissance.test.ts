import { expect, it } from 'vitest'
import type { RecognizedItemDto } from '@/common/types/listingRecognition'
import { identite } from './reconnaissance'

it('keeps two series in Japanese apart: a correction of one never touches the other', () => {
  const read = (title: string) => identite({ seriesTitleAsRead: title, volumeNumber: 1, editionHint: null } as RecognizedItemDto)
  expect(read('進撃の巨人')).not.toBe(read('鋼の錬金術師'))
  expect(read('One-Piece !')).toBe(read('one piece'))
})
