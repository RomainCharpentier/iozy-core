import { fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { WorkElementDto } from '@/common/types/api'
import { GrilleElements } from './GrilleElements'

const animate = vi.fn()
const origin = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')

beforeEach(() => {
  animate.mockClear()
  Element.prototype.animate = function (this: Element) {
    animate(this.getAttribute('data-element-cle'))
    return {} as Animation
  }
})
afterEach(() => {
  if (origin) Object.defineProperty(Element.prototype, 'animate', origin)
  else Reflect.deleteProperty(Element.prototype, 'animate')
  vi.unstubAllGlobals()
})

function volume(number: number, state: WorkElementDto['state']): WorkElementDto {
  return { key: `volume-${number}`, number, label: `Tome ${number}`, state, optional: false, coverImageUrl: null } as WorkElementDto
}

function grid(...elements: WorkElementDto[]) {
  return (
    <GrilleElements
      elements={elements}
      forme="aspect-[2/3]"
      jaquetteOeuvre={null}
      gesteDe={() => 'numero'}
      onJeLAi={() => {}}
      immobile={false}
      consultation={false}
      enCours={new Set()}
    />
  )
}

it('fades only the tile that was just added or removed, never the whole grid on opening', () => {
  const { rerender } = render(grid(volume(1, 'OWNED'), volume(2, 'MISSING')))
  expect(animate).not.toHaveBeenCalled()

  rerender(grid(volume(1, 'OWNED'), volume(2, 'OWNED')))
  expect(animate.mock.calls).toEqual([['volume-2']])

  rerender(grid(volume(1, 'MISSING'), volume(2, 'OWNED')))
  expect(animate.mock.calls).toEqual([['volume-2'], ['volume-1']])
})

it('stays still under reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const { rerender } = render(grid(volume(1, 'MISSING')))
  rerender(grid(volume(1, 'OWNED')))
  expect(animate).not.toHaveBeenCalled()
})

it('puts a veil between a cover and the name written on it, and a shorter one under the number of an owned volume', () => {
  const cover = 'https://covers.test/a.jpg'
  const named = (key: string, state: WorkElementDto['state']): WorkElementDto => ({ ...volume(1, state), key, number: null, label: key, coverImageUrl: cover })
  const { container } = render(grid(named('Joker Tiles', 'MISSING'), named('Azul', 'OWNED'), { ...volume(3, 'MISSING'), coverImageUrl: cover }, { ...volume(4, 'OWNED'), coverImageUrl: cover }))
  expect(container.querySelectorAll('[data-voile]')).toHaveLength(3)
})

it('shows the cover of the work on an owned volume whose own cover does not load', () => {
  const { container } = render(
    <GrilleElements
      elements={[{ ...volume(7, 'OWNED'), coverImageUrl: 'https://covers.test/dead.jpg' }]}
      forme="aspect-[2/3]"
      jaquetteOeuvre="https://covers.test/work.jpg"
      gesteDe={() => null}
      onJeLAi={() => {}}
      immobile={false}
      consultation={false}
      enCours={new Set()}
    />,
  )
  fireEvent.error(container.querySelector('img')!)
  expect(container.querySelector('img')).toHaveAttribute('src', 'https://covers.test/work.jpg')
})
