import {
  ACCESS_TOKEN_KEY,
  CURRENT_USER_KEY,
  REFRESH_TOKEN_KEY,
  type LoginResponse,
} from '../entities/user/model'

const API_URL = 'http://127.0.0.1:8000'

function clearAuthState() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(CURRENT_USER_KEY)
}

export async function authenticatedFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  let accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)

  const sendRequest = () => {
    const headers = new Headers(options.headers)

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`)
    }

    return fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    })
  }

  const response = await sendRequest()

  if (response.status !== 401) {
    return response
  }

  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)

  if (!refreshToken) {
    return response
  }

  try {
    const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })

    if (!refreshResponse.ok) {
      clearAuthState()
      return response
    }

    const tokens = (await refreshResponse.json()) as LoginResponse

    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token)
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token)
    accessToken = tokens.access_token

    const retryResponse = await sendRequest()

    if (retryResponse.status === 401) {
      clearAuthState()
    }

    return retryResponse
  } catch {
    clearAuthState()
    return response
  }
}