import { useContext } from 'react'
import { ThemeContext } from '../context/ThemeContext.js'

/**
 * Consumes the FlowMind workspace theme context.
 * Must be used inside <ThemeProvider>.
 */
export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === null) {
    throw new Error('useTheme must be used within a ThemeProvider.')
  }
  return context
}

export default useTheme
