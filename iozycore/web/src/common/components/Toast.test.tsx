/**
 * <b>An "Annuler" that fails says so.</b> Some undo gestures call the server
 * directly: a refusal closed the message as if everything had been restored.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { useToast } from '@/common/lib/toast'
import { ToastProvider } from './Toast'

function Remove() {
  const toast = useToast()
  return (
    <button type="button" onClick={() => toast('Expérience supprimée', { label: 'Annuler', onAction: () => Promise.reject(new Error('Serveur injoignable')) })}>
      Supprimer
    </button>
  )
}

it('says that the undo failed, and why', async () => {
  render(
    <ToastProvider>
      <Remove />
    </ToastProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))

  expect(await screen.findByText('« Annuler » a échoué : Serveur injoignable')).toBeInTheDocument()
})
