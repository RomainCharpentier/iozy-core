/** What the photos found took an engine call: correcting the title must not throw it away. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { ListingDetectionPanel } from './ListingDetectionPanel'
import type { AnalyzeListingResponse, RecognizedItemDto } from '@/common/types/listingRecognition'

const api = vi.hoisted(() => ({ analyzeListing: vi.fn(), analyzeUploadedPhotos: vi.fn() }))
vi.mock('@/common/api/listingRecognition', () => api)
vi.mock('@/common/lib/photosAAnalyser', () => ({
  preparerLesPhotos: (files: File[]) => Promise.resolve({ retenues: files, message: null }),
}))

function read(title: string, byPhotos: boolean): AnalyzeListingResponse {
  const item = {
    seriesTitle: title, seriesTitleAsRead: title, volumeNumber: 1, editionHint: null, hasExactIdentifier: false,
    confidence: 'HIGH', sources: [byPhotos ? 'VISION' : 'TEXT'], sourceLabels: [], evidence: [], sourceImages: [],
    boxes: [], catalogStatus: 'IN_CATALOG', entityId: null, editionOptions: [], preselected: true, readyForAnalysis: false,
  } as unknown as RecognizedItemDto
  return { visionStatus: byPhotos ? 'SUCCESS' : null, items: [item], unidentifiedCount: 0, notInCatalogCount: 0 } as unknown as AnalyzeListingResponse
}

function panel(title: string, onPrefillSeries: (series: string, edition: string | null) => void = () => {}) {
  return (
    <QueryClientProvider client={client}>
      <ListingDetectionPanel
        title={title}
        description=""
        imageUrls={[]}
        dejaDansLeLot={() => false}
        onConfirm={() => {}}
        onPrefillSeries={onPrefillSeries}
        tomesDansLeLot={0}
      />
    </QueryClientProvider>
  )
}

let client: QueryClient
beforeEach(() => {
  vi.clearAllMocks()
  client = new QueryClient()
})

it('still reads the text after an engine that saw nothing', async () => {
  api.analyzeUploadedPhotos.mockResolvedValue({ ...read('Monster', false), visionStatus: 'NO_ENGINE' })
  api.analyzeListing.mockResolvedValue(read('Berserk', false))
  const { rerender } = render(panel(''))
  await userEvent.upload(screen.getByLabelText('Choisir des photos du lot à analyser'), new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
  await screen.findAllByText(/Monster/)

  rerender(panel('Berserk'))

  expect((await screen.findAllByText(/Berserk/, undefined, { timeout: 2000 })).length).toBeGreaterThan(0)
})

it('keeps what the photos found when the title is typed afterwards', async () => {
  api.analyzeUploadedPhotos.mockResolvedValue(read('Monster', true))
  api.analyzeListing.mockResolvedValue(read('Lot de mangas', false))
  const { rerender } = render(panel(''))
  await userEvent.upload(screen.getByLabelText('Choisir des photos du lot à analyser'), new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
  expect((await screen.findAllByText(/Monster/)).length).toBeGreaterThan(0)

  rerender(panel('Lot de mangas'))
  await waitFor(() => expect(api.analyzeListing).toHaveBeenCalled(), { timeout: 2000 })
  await new Promise((done) => setTimeout(done, 50))

  expect(screen.getAllByText(/Monster/).length).toBeGreaterThan(0)
})

it('hands over the edition with the series when only the volumes are missing', async () => {
  api.analyzeListing.mockResolvedValue({
    ...read('', false), items: [], announcedVolumeCount: 6, announcedSeriesTitle: 'dragon ball', announcedEdition: 'Full Color',
  })
  const onPrefillSeries = vi.fn()
  render(panel('FR - Lot dragon ball full color - 6 tomes', onPrefillSeries))

  await userEvent.click(await screen.findByRole('button', { name: /Renseigner les tomes/ }, { timeout: 2000 }))

  expect(onPrefillSeries).toHaveBeenCalledWith('dragon ball', 'Full Color')
})
