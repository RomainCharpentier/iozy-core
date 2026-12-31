import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readReminder, setReminder } from './releaseReminder'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))
vi.mock('@/common/api/client', () => api)

const unsubscribe = vi.fn()
const subscription = { endpoint: 'https://push/1', unsubscribe }
const pushManager = { getSubscription: vi.fn(), subscribe: vi.fn() }
const notification = { permission: 'default', requestPermission: vi.fn() }

function browser(registration: unknown) {
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration: () => Promise.resolve(registration) } })
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', notification)
}

beforeEach(() => {
  vi.resetAllMocks()
  notification.permission = 'default'
  api.get.mockResolvedValue({ publicKey: 'KEY' })
  api.post.mockResolvedValue({ on: true })
  pushManager.getSubscription.mockResolvedValue(null)
  pushManager.subscribe.mockResolvedValue(subscription)
})
afterEach(() => vi.unstubAllGlobals())

it('says nothing where no worker can show a notification', async () => {
  browser(undefined)
  expect(await readReminder()).toBeNull()
})

it('is off until this browser is registered for this account', async () => {
  browser({ pushManager })
  expect(await readReminder()).toEqual({ on: false })
  expect(api.post).not.toHaveBeenCalled()

  notification.permission = 'granted'
  pushManager.getSubscription.mockResolvedValue(subscription)
  expect(await readReminder()).toEqual({ on: true })
  expect(api.post).toHaveBeenCalledWith('/reminders/device/status', { endpoint: 'https://push/1' })
})

it('registers the browser once the permission is given, and only then', async () => {
  browser({ pushManager })
  notification.requestPermission.mockResolvedValue('denied')
  await expect(setReminder(true)).rejects.toThrow('bloquées')
  expect(api.put).not.toHaveBeenCalled()

  notification.requestPermission.mockResolvedValue('granted')
  expect(await setReminder(true)).toEqual({ on: true })
  expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: 'KEY' })
  expect(api.put).toHaveBeenCalledWith('/reminders/device', { endpoint: 'https://push/1', on: true })
})

it('forgets the browser on both sides when it is turned off', async () => {
  browser({ pushManager })
  pushManager.getSubscription.mockResolvedValue(subscription)
  expect(await setReminder(false)).toEqual({ on: false })
  expect(api.put).toHaveBeenCalledWith('/reminders/device', { endpoint: 'https://push/1', on: false })
  expect(unsubscribe).toHaveBeenCalled()
})
