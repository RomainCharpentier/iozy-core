/**
 * <b>The page of one volume.</b>
 *
 * <p>What breaks silently: a price or a date nobody knows written as zero or
 * left blank, the copy or the readings of another volume, a visitor shown
 * a collection that is not theirs.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { possession, tome } from '@/test/fixtures'
import { ContenuTome } from './ContenuTome'

const texte = () => document.body.textContent!.replace(/\s/g, ' ')

describe('the page of one volume', () => {
  it('shows its edition, its two prices and the copy owned', () => {
    const variante = { ...tome(3), attributes: { volumeNumber: 3, releaseDate: '2022-03-02' } }
    render(
      <ContenuTome
        edition="Kana"
        variante={variante}
        jaquetteSerie={null}
        prix={{ group: 'Kana', newPrice: 6.9, usedPrice: 2.5, ownedCount: 1 }}
        exemplaires={[{ ...possession({ entityId: 'frieren', variantId: variante.id }), purchasePrice: 5 }]}
        lectures={[{ id: 'l', entityId: 'frieren', variantId: variante.id, experienceType: 'READ', occurredAt: '2026-02-01', rating: 8, comment: null }]}
        voulu={false}
        invite={false}
      />,
    )
    expect(texte()).toContain('Kana')
    expect(texte()).toContain('6,90 €')
    expect(texte()).toContain('≈ 2,50 €')
    expect(texte()).toContain('Dans ta collection depuis le 15 janv. 2026')
    expect(texte()).toContain('Payé 5,00 €')
    expect(texte()).toContain('8/10')
  })

  it('says what is unknown, and a missing volume is not in the collection', () => {
    render(<ContenuTome edition="" jaquetteSerie={null} exemplaires={[]} lectures={[]} voulu invite={false} />)
    expect(texte()).toContain('Non précisée')
    expect(texte()).toContain('Date inconnue')
    expect(screen.getAllByText('Inconnu')).toHaveLength(2)
    expect(texte()).toContain('Pas encore à toi, il est dans tes envies.')
    expect(texte()).not.toMatch(/0,00/)
  })

  it('shows a visitor no copy', () => {
    render(<ContenuTome edition="Kana" jaquetteSerie={null} exemplaires={[]} lectures={[]} voulu={false} invite />)
    expect(screen.queryByRole('region', { name: 'Mon exemplaire' })).not.toBeInTheDocument()
  })
})
