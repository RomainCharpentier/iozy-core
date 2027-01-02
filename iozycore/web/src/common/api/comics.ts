import { buildQuery, get } from './client'

/** One album of a comic, as the BnF numbers it. */
export interface ComicAlbumDto {
  number: number
  title: string
  imageUrl: string | null
}

export function listComicAlbums(bnfId: string): Promise<ComicAlbumDto[]> {
  return get<ComicAlbumDto[]>(`/comics/albums${buildQuery({ bnfId })}`)
}

/** The albums of a common series shipped with the app: at once, while `listComicAlbums` asks the BnF. */
export function shippedComicAlbums(bnfId: string): Promise<ComicAlbumDto[]> {
  return get<ComicAlbumDto[]>(`/comics/albums/shipped${buildQuery({ bnfId })}`)
}
