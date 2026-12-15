import { describe, expect, it } from 'vitest'
import { pageTitle } from './pageTitle'

describe('pageTitle', () => {
  it('names the page, whatever the data on it', () => {
    expect(pageTitle('/', true)).toBe('IozyCore · Accueil')
    expect(pageTitle('/stats', true)).toBe('IozyCore · Statistiques')
  })

  it('gives a work page the same title for every work', () => {
    expect(pageTitle('/entity/12', true)).toBe('IozyCore · Fiche')
    expect(pageTitle('/entity/99', true)).toBe('IozyCore · Fiche')
  })

  it('covers sub-pages with the title of their page', () => {
    expect(pageTitle('/collection', true)).toBe('IozyCore · Ma collection')
    expect(pageTitle('/collection/3', true)).toBe('IozyCore · Ma collection')
    expect(pageTitle('/administration/comptes', true)).toBe('IozyCore · Comptes')
    expect(pageTitle('/administration', true)).toBe('IozyCore · Administration')
  })

  it('says Connexion while the sign-in screen is shown, on any address', () => {
    expect(pageTitle('/stats', false)).toBe('IozyCore · Connexion')
  })

  it('leaves the public shared space out of the sign-in rule', () => {
    expect(pageTitle('/public/share/abc', false)).toBe('IozyCore · Espace partagé')
    expect(pageTitle('/u/lea', false)).toBe('IozyCore · Profil')
    expect(pageTitle('/u/lea/collection/manga', false)).toBe('IozyCore · Profil')
  })

  it('says so on an unknown address', () => {
    expect(pageTitle('/nimporte-quoi', true)).toBe('IozyCore · Page introuvable')
  })
})
