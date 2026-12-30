import { useAuth } from '@clerk/react'
import '@fontsource-variable/manrope'
import '@fontsource-variable/geist-mono'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import HowItWorks from '../components/HowItWorks'
import NodesSection from '../components/NodesSection'
import UseCaseSection from '../components/UseCaseSection'
import SecuritySection from '../components/SecuritySection'
import Footer from '../components/Footer'

export default function LandingPage() {
  const { isSignedIn } = useAuth()
  const isAuthenticated = Boolean(isSignedIn)

  return (
    <div className="landing-typography min-h-screen bg-zinc-950 text-[#FAFAFA]">
      <Navbar isAuthenticated={isAuthenticated} />
      <main>
        <Hero isAuthenticated={isAuthenticated} />
        <HowItWorks />
        <NodesSection />
        <UseCaseSection />
        <SecuritySection />
      </main>
      <Footer isAuthenticated={isAuthenticated} />
    </div>
  )
}
