import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PhotoProfil } from './PhotoProfil'

const share = vi.hoisted(() => ({ setAvatar: vi.fn(), removeAvatar: vi.fn() }))
vi.mock('@/common/api/share', () => share)

it('forgets a photo that was refused once the old one is removed', async () => {
  share.setAvatar.mockRejectedValueOnce(new Error('Image trop lourde'))
  share.removeAvatar.mockResolvedValueOnce(undefined)
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <PhotoProfil aUnePhoto />
    </QueryClientProvider>,
  )

  await userEvent.upload(
    container.querySelector<HTMLInputElement>('input[type=file]')!,
    new File(['x'], 'moi.png', { type: 'image/png' }),
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('Image trop lourde')

  await userEvent.click(screen.getByRole('button', { name: 'Retirer la photo' }))
  await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
})
