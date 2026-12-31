import { get } from './client'

/** The covers of the door that the server has ready, by key: the page draws the others. */
export function listShowcase(): Promise<string[]> {
  return get<string[]>('/public/showcase')
}

export function showcaseCoverAddress(key: string): string {
  return `/api/public/showcase/${key}`
}
