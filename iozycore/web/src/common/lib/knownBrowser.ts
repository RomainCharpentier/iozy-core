const STORAGE_KEY = 'iozycore.known-browser'

/** Someone signed in here once: the door offers to sign in, not to sign up. Says nothing of who. */
export function rememberBrowser(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Storage refused: the door opens on the sign-up, one click from the sign-in.
  }
}

export function isKnownBrowser(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}
