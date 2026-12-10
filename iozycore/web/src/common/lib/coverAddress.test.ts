/**
 * <b>A Google Books cover without its page curl.</b> What breaks silently: the
 * curl drawn on every thumbnail, or an address broken by the cleaning.
 */
import { describe, expect, it } from 'vitest'
import { sansCoinCorne } from './coverAddress'

describe('the address of a cover', () => {
  it('drops the page curl Google Books draws, and nothing else', () => {
    expect(sansCoinCorne('https://books.google.com/books/content?id=6w&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api')).toBe(
      'https://books.google.com/books/content?id=6w&printsec=frontcover&img=1&zoom=1&source=gbs_api',
    )
    expect(sansCoinCorne('https://books.google.com/books/content?id=6w&zoom=1&edge=curl')).toBe(
      'https://books.google.com/books/content?id=6w&zoom=1',
    )
    expect(sansCoinCorne('https://catalogue.bnf.fr/couverture?&appName=NE&couverture=1')).toBe(
      'https://catalogue.bnf.fr/couverture?&appName=NE&couverture=1',
    )
  })
})
