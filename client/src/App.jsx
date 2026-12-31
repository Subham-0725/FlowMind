import { ClerkProvider } from '@clerk/react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import SignInPage from './pages/SignInPage'
import SignUpPage from './pages/SignUpPage'
import DashboardPage from './pages/DashboardPage'
import SettingsPage from './pages/SettingsPage'
import ProtectedRoute from './components/ProtectedRoute'
import AppUserProvider from './context/AppUserProvider'
import ThemeProvider from './context/ThemeProvider'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

function MissingClerkKeyScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-4 text-[#FAFAFA]">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#111113] p-6 text-center">
        <h1 className="text-lg font-bold text-[#FAFAFA]">
          Clerk Configuration Missing
        </h1>
        <p className="mt-2 text-sm text-[#B4B4BC]">
          Please set <code className="font-mono text-rose-300">VITE_CLERK_PUBLISHABLE_KEY</code>{' '}
          in <code className="font-mono text-zinc-300">client/.env</code> and
          restart the dev server.
        </p>
      </div>
    </div>
  )
}

function ClerkRoutes() {
  const navigate = useNavigate()

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInForceRedirectUrl="/dashboard"
      signUpForceRedirectUrl="/dashboard"
      afterSignOutUrl="/"
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
    >
      <AppUserProvider>
        <ThemeProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/sign-in/*" element={<SignInPage />} />
            <Route path="/sign-up/*" element={<SignUpPage />} />
            <Route path="/login" element={<Navigate to="/sign-in" replace />} />
            <Route path="/register" element={<Navigate to="/sign-up" replace />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </ThemeProvider>
      </AppUserProvider>
    </ClerkProvider>
  )
}

export default function App() {
  if (!PUBLISHABLE_KEY) {
    return <MissingClerkKeyScreen />
  }

  return (
    <BrowserRouter>
      <ClerkRoutes />
    </BrowserRouter>
  )
}
