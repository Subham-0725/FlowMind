export const THEME_OPTIONS = Object.freeze([
  {
    value: 'light',
    label: 'Light',
    description: 'Bright workspace appearance',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare dark appearance',
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match your device setting',
  },
])

const VALID_THEMES = new Set(['light', 'dark', 'system'])

/**
 * Returns `{ theme }` only when `nextTheme` differs from the confirmed value.
 * Prevents redundant PATCH requests.
 */
export function buildThemePreferencePayload(currentTheme, nextTheme) {
  if (!VALID_THEMES.has(nextTheme)) {
    return null
  }
  if (currentTheme === nextTheme) {
    return null
  }
  return { theme: nextTheme }
}

/**
 * Returns `{ emailNotifications }` only when `nextValue` is a boolean that
 * differs from the confirmed value.
 */
export function buildEmailNotificationsPayload(currentValue, nextValue) {
  if (typeof nextValue !== 'boolean') {
    return null
  }
  if (currentValue === nextValue) {
    return null
  }
  return { emailNotifications: nextValue }
}

/**
 * Identifies errors where the backend may have persisted the change even
 * though the frontend did not receive a valid confirmation.
 */
export function isAmbiguousPreferenceError(error) {
  const code = error?.code
  return (
    code === 'NETWORK_ERROR' ||
    code === 'REQUEST_TIMEOUT' ||
    code === 'INVALID_PREFERENCES_RESPONSE' ||
    code === 'INVALID_RESPONSE'
  )
}

/**
 * Returns safe, user-facing copy for preference mutation errors.
 * Never exposes raw stack traces, HTML, or internal backend details.
 */
export function getPreferenceErrorCopy(error) {
  const code = error?.code
  const status = error?.status

  if (code === 'NETWORK_ERROR') {
    return {
      message:
        'Could not reach the server. Your change may or may not have been saved. Refresh status before retrying.',
      ambiguous: true,
    }
  }

  if (code === 'REQUEST_TIMEOUT') {
    return {
      message:
        'The request timed out. Your change may have been saved. Refresh status before retrying.',
      ambiguous: true,
    }
  }

  if (code === 'VALIDATION_ERROR') {
    return {
      message: 'That preference value could not be accepted. Please try again.',
      ambiguous: false,
    }
  }

  if (code === 'PREFERENCES_UPDATE_IN_PROGRESS') {
    return {
      message: 'Another preference update is still saving. Please wait a moment.',
      ambiguous: false,
    }
  }

  if (status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
    return {
      message: 'Too many requests. Wait a moment and try again.',
      ambiguous: false,
    }
  }

  if (status === 503 || code === 'SERVICE_UNAVAILABLE') {
    return {
      message: 'The service is temporarily unavailable. Please try again shortly.',
      ambiguous: false,
    }
  }

  if (
    code === 'INVALID_PREFERENCES_RESPONSE' ||
    code === 'INVALID_RESPONSE'
  ) {
    return {
      message:
        'Received an unexpected response. Refresh status to confirm your saved settings.',
      ambiguous: true,
    }
  }

  if (status >= 500 || code === 'INTERNAL_ERROR' || code === 'DATABASE_ERROR') {
    return {
      message: 'A temporary server error occurred. Please try again.',
      ambiguous: false,
    }
  }

  return {
    message: 'Unable to save your preference right now. Please try again.',
    ambiguous: false,
  }
}
