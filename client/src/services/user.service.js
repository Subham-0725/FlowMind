/**
 * Framework-independent User API service.
 * Uses dependency injection (`api` returned from `useApi()` or `createApiClient()`)
 * so services never call React hooks directly or hardcode backend origins.
 */
export async function getCurrentUser(api, { signal } = {}) {
  const response = await api.get('/users/me', { signal })
  return response?.data ?? null
}

export async function updateUserPreferences(api, preferences, { signal } = {}) {
  const response = await api.patch('/users/me/preferences', preferences, {
    signal,
  })
  return response?.data ?? null
}

export function createUserService(api) {
  return {
    getCurrentUser: (options) => getCurrentUser(api, options),
    updateUserPreferences: (preferences, options) =>
      updateUserPreferences(api, preferences, options),
  }
}

export default {
  getCurrentUser,
  updateUserPreferences,
  createUserService,
}
