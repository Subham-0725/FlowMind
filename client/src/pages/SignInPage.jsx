import { SignIn, useAuth } from '@clerk/react'
import { Navigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import AuthStateWrapper, {
  AuthLoadingState,
} from '../components/AuthStateWrapper'
import { flowMindAuthAppearance } from '../components/ClerkAppearance'

export default function SignInPage() {
  const { isLoaded, isSignedIn } = useAuth()

  if (isLoaded && isSignedIn) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthLayout>
      <AuthStateWrapper>
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          forceRedirectUrl="/dashboard"
          fallback={<AuthLoadingState label="Loading sign-in form..." />}
          appearance={flowMindAuthAppearance}
        />
      </AuthStateWrapper>
    </AuthLayout>
  )
}
