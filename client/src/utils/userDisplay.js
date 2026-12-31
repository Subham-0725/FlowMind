const normalizeName = (value) =>
  typeof value === 'string' ? value.trim() : ''

/**
 * Generates the dashboard greeting from the MongoDB-backed application user.
 * - Prefers trimmed `firstName`.
 * - Falls back to trimmed `lastName` when `firstName` is empty/missing.
 * - Falls back to `Welcome to FlowMind` when both names are unavailable.
 * - Never derives a display name from email or outputs `null`/`undefined`.
 */
export function getDashboardGreeting(user) {
  const firstName = normalizeName(user?.firstName)
  if (firstName) {
    return `Welcome, ${firstName}`
  }

  const lastName = normalizeName(user?.lastName)
  if (lastName) {
    return `Welcome, ${lastName}`
  }

  return 'Welcome to FlowMind'
}

export default { getDashboardGreeting }
