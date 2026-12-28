/** What is being typed on a work page stays when something else of the page is saved. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import type { MangaEditionDto } from '@/common/types/purchaseAnalysis'
import { useBrouillonInspecteur } from './useBrouillonInspecteur'

const api = vi.hoisted(() => ({ updateEdition: vi.fn(), createEdition: vi.fn(), setEditionTotal: vi.fn(), mergeEntityAttributes: vi.fn(), removeEntityAttribute: vi.fn(), saveRemark: vi.fn() }))
vi.mock('@/common/api/entities', () => api)
vi.mock('@/common/api/purchaseAnalysis', () => api)
vi.mock('@/common/api/editionTotal', () => api)
vi.mock('@/common/api/works', () => api)

const NONE: string[] = []
const NOTHING = {}

it('keeps a field being typed when the cover changes, and still reads the other fields again', () => {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const { result, rerender } = renderHook(
    ({ entityId = 'e1', attributes }: { entityId?: string; attributes: Record<string, unknown> }) =>
      useBrouillonInspecteur({ entityId, entityTitle: 'Akira', attributes, champsSaisis: NONE, customFieldKeys: NONE, edition: null }),
    { wrapper, initialProps: { attributes: { coverImageUrl: 'a.jpg', author: 'Otomo' } } as { entityId?: string; attributes: Record<string, unknown> } },
  )
  act(() => result.current.attributs.saisir('note', 'Une longue remarque'))

  rerender({ attributes: { coverImageUrl: 'b.jpg', author: 'Katsuhiro Otomo' } })
  expect(result.current.attributs.valeur('note')).toBe('Une longue remarque')
  expect(result.current.attributs.valeur('author')).toBe('Katsuhiro Otomo')

  // The same page shows another work: nothing typed for the first one follows.
  rerender({ entityId: 'e2', attributes: { author: 'Miura' } })
  expect(result.current.attributs.valeur('note')).toBe('')

  act(() => result.current.attributs.saisir('note', 'Autre chose'))
  act(() => result.current.annuler())
  expect(result.current.attributs.valeur('note')).toBe('')
})

it('sends the remark by its private route, never with the shared attributes', async () => {
  api.saveRemark.mockResolvedValue(undefined)
  api.mergeEntityAttributes.mockClear()
  const attributes = { note: 'Offert par Paul' }
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  const { result } = renderHook(
    () => useBrouillonInspecteur({ entityId: 'e1', entityTitle: 'Akira', attributes, champsSaisis: NONE, customFieldKeys: NONE, edition: null }),
    { wrapper },
  )
  act(() => result.current.attributs.saisir('note', 'Prêté'))
  await act(() => result.current.enregistrer())
  expect(api.saveRemark).toHaveBeenLastCalledWith('e1', 'Prêté')

  act(() => result.current.attributs.saisir('note', ''))
  await act(() => result.current.enregistrer())
  expect(api.saveRemark).toHaveBeenLastCalledWith('e1', '')
  expect(api.mergeEntityAttributes).not.toHaveBeenCalled()
  expect(api.removeEntityAttribute).not.toHaveBeenCalled()
})

it('clears the total and the publisher of an edition when their fields are emptied', async () => {
  api.updateEdition.mockResolvedValue({})
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  const info = { id: 'k', totalVolumes: 6, publisher: 'Kana', outOfPrint: false, betterEditionAnnounced: false, betterEditionNote: null } as unknown as MangaEditionDto
  const { result } = renderHook(
    () => useBrouillonInspecteur({ entityId: 'e1', entityTitle: 'Akira', attributes: NOTHING, champsSaisis: NONE, customFieldKeys: NONE, edition: { nom: 'Kana', info } }),
    { wrapper },
  )
  act(() => result.current.edition!.modifier({ totalVolumes: '', publisher: '' }))
  await act(() => result.current.enregistrer())

  expect(api.setEditionTotal).toHaveBeenCalledWith('e1', 'Kana', null)
  expect(api.updateEdition).toHaveBeenCalledWith('k', expect.objectContaining({ publisher: '' }))
})

function onEdition(first: { entityId: string; info: MangaEditionDto | null }) {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(
    ({ entityId, info }) =>
      useBrouillonInspecteur({ entityId, entityTitle: 'Akira', attributes: NOTHING, champsSaisis: NONE, customFieldKeys: NONE, edition: { nom: 'Standard', info } }),
    { wrapper, initialProps: first },
  )
}
const KANA = { id: 'k', totalVolumes: 6, publisher: 'Kana', outOfPrint: false, betterEditionAnnounced: false, betterEditionNote: null } as unknown as MangaEditionDto

it('keeps the publisher being typed when the total changes, and never takes it to another work', () => {
  const { result, rerender } = onEdition({ entityId: 'e1', info: KANA })
  act(() => result.current.edition!.modifier({ publisher: 'Glénat' }))

  rerender({ entityId: 'e1', info: { ...KANA, totalVolumes: 7 } })
  expect(result.current.edition).toMatchObject({ publisher: 'Glénat', totalVolumes: '7' })

  rerender({ entityId: 'e2', info: { ...KANA, totalVolumes: 7 } })
  expect(result.current.edition).toMatchObject({ publisher: 'Kana' })
})

it('is no longer modified once saved, even when the server writes it another way', async () => {
  api.updateEdition.mockResolvedValue({})
  const { result, rerender } = onEdition({ entityId: 'e1', info: KANA })
  act(() => result.current.edition!.modifier({ publisher: 'Kana ', betterEditionNote: ' ' }))
  expect(result.current.modifie).toBe(false)
  act(() => result.current.edition!.modifier({ totalVolumes: '048' }))
  await act(() => result.current.enregistrer())
  rerender({ entityId: 'e1', info: { ...KANA, totalVolumes: 48 } })
  expect(result.current.modifie).toBe(false)

  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const number = renderHook(
    ({ attributes }: { attributes: Record<string, unknown> }) =>
      useBrouillonInspecteur({ entityId: 'e1', entityTitle: 'Akira', attributes, champsSaisis: NONE, customFieldKeys: NONE, edition: null }),
    { wrapper, initialProps: { attributes: { totalVolumes: 40 } } },
  )
  api.mergeEntityAttributes.mockResolvedValue({})
  act(() => number.result.current.attributs.saisir('totalVolumes', '048'))
  await act(() => number.result.current.enregistrer())
  number.rerender({ attributes: { totalVolumes: 48 } })
  expect(number.result.current.modifie).toBe(false)

  api.removeEntityAttribute.mockResolvedValue({})
  act(() => number.result.current.attributs.saisir('totalVolumes', ''))
  await act(() => number.result.current.enregistrer())
  expect(number.result.current.attributs.valeur('totalVolumes')).toBe('')
})
