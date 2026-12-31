import { get, post, put } from '@/common/api/client'

/**
 * The reminder of the releases of the day, on THIS browser: the permission
 * belongs to the browser, so one turns it on where one wants to be told.
 */

/** The worker that shows the notification. None: in development, or on a site without HTTPS. */
async function worker(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return undefined
  return navigator.serviceWorker.getRegistration()
}

/** `null` when this browser cannot be told anything. */
export async function readReminder(): Promise<{ on: boolean } | null> {
  const registration = await worker()
  if (!registration) return null
  const subscription = Notification.permission === 'granted' ? await registration.pushManager.getSubscription() : null
  return subscription ? post<{ on: boolean }>('/reminders/device/status', { endpoint: subscription.endpoint }) : { on: false }
}

export async function setReminder(on: boolean): Promise<{ on: boolean }> {
  const registration = await worker()
  if (!registration) throw new Error('Ce navigateur ne reçoit pas de notifications.')
  if (!on) {
    const subscription = await registration.pushManager.getSubscription()
    if (subscription) {
      await put('/reminders/device', { endpoint: subscription.endpoint, on })
      await subscription.unsubscribe()
    }
    return { on }
  }
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Les notifications de ce site sont bloquées dans ton navigateur.')
  const { publicKey } = await get<{ publicKey: string }>('/reminders/key')
  // An older subscription may hold the key of another installation: the push service would refuse every message.
  await (await registration.pushManager.getSubscription())?.unsubscribe()
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
  await put('/reminders/device', { endpoint: subscription.endpoint, on })
  return { on }
}
