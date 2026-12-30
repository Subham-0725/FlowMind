import { useAuth } from '@clerk/react'
import { Navigate } from 'react-router-dom'
import { Loader2, Workflow } from 'lucide-react'

export default function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth()

  if (!isLoaded) {
    return (
      <div className="landing-typography flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4 text-[#FAFAFA]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
            <Workflow className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-[-0.025em]">
            FlowMind
          </span>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[#91919C]">
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-indigo-400"
            aria-hidden="true"
          />
          <span>Loading workspace...</span>
        </div>
      </div>
    )
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />
  }

  return children
}
