import { useNavigate } from 'react-router-dom'
import { AuthPage } from './AuthPage'

/** Where an invitation link leads. Its secret is after `#`, as in ResetPasswordPage. */
export function InvitationPage() {
  const navigate = useNavigate()
  return (
    // `replace`: the used link leaves the history.
    <AuthPage invitation={window.location.hash.slice(1)} onEntered={() => navigate('/', { replace: true })} />
  )
}
