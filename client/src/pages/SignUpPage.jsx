import { SignUp, useAuth } from '@clerk/react'
import { Navigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import AuthStateWrapper, {
  AuthLoadingState,
} from '../components/AuthStateWrapper'
import { flowMindAuthAppearance } from '../components/ClerkAppearance'

export default function SignUpPage() {
  const { isLoaded, isSignedIn } = useAuth()

  if (isLoaded && isSignedIn) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthLayout>
      <AuthStateWrapper>
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard"
          fallback={<AuthLoadingState label="Loading sign-up form..." />}
          appearance={flowMindAuthAppearance}
        />
      </AuthStateWrapper>
    </AuthLayout>
  )
}
