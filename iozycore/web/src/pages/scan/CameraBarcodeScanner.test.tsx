/** The camera loop outlives the renders of the page, and the page may leave before the camera answers. */
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CameraBarcodeScanner } from './CameraBarcodeScanner'

const detect = vi.fn()
const getUserMedia = vi.fn()
const stopTrack = vi.fn()
const stream = { getTracks: () => [{ stop: stopTrack }] }

beforeEach(() => {
  vi.clearAllMocks()
  detect.mockResolvedValue([])
  getUserMedia.mockResolvedValue(stream)
  vi.stubGlobal('BarcodeDetector', class { detect = detect })
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'mediaDevices')
})

it('gives a code to the page as it is now, not as it was when the camera started', async () => {
  const before = vi.fn()
  const now = vi.fn()
  const { rerender } = render(<CameraBarcodeScanner onScan={before} />)
  await userEvent.click(screen.getByRole('button', { name: 'Démarrer le scan' }))
  await screen.findByRole('button', { name: 'Arrêter le scan' })

  rerender(<CameraBarcodeScanner onScan={now} />)
  detect.mockResolvedValue([{ rawValue: '9782723488525' }])

  await waitFor(() => expect(now).toHaveBeenCalledWith('9782723488525'))
  expect(before).not.toHaveBeenCalled()
})

it('gives one code per frame', async () => {
  const onScan = vi.fn()
  detect.mockResolvedValueOnce([{ rawValue: '9782723488525' }, { rawValue: '9782505000000' }])
  render(<CameraBarcodeScanner onScan={onScan} />)
  await userEvent.click(screen.getByRole('button', { name: 'Démarrer le scan' }))

  await waitFor(() => expect(detect.mock.calls.length).toBeGreaterThan(1))
  expect(onScan.mock.calls).toEqual([['9782723488525']])
})

it('turns the camera off when the picture cannot start', async () => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('refused'))
  render(<CameraBarcodeScanner onScan={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Démarrer le scan' }))

  expect(await screen.findByText(/Impossible d'accéder à la caméra/)).toBeInTheDocument()
  expect(stopTrack).toHaveBeenCalled()
})

it('turns the camera off when it answers after the page was left', async () => {
  let allow: (s: typeof stream) => void = () => {}
  getUserMedia.mockReturnValue(new Promise((resolve) => (allow = resolve)))
  const { unmount } = render(<CameraBarcodeScanner onScan={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Démarrer le scan' }))
  await waitFor(() => expect(getUserMedia).toHaveBeenCalled())

  unmount()
  await act(async () => allow(stream))

  expect(stopTrack).toHaveBeenCalled()
})
