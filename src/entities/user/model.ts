export function getCurrentUser(): User | null {
  const value = localStorage.getItem(CURRENT_USER_KEY)
  if (!value) return null

  try {
    return JSON.parse(value) as User
  } catch {
    localStorage.removeItem(CURRENT_USER_KEY)
    return null
  }
}

export type User = {
  id: number
  username: string
  email: string
}

export type LoginResponse = {
  access_token: string
  refresh_token: string
  token_type: string
}

export const ACCESS_TOKEN_KEY = 'comment-classifier-access-token'
export const REFRESH_TOKEN_KEY = 'comment-classifier-refresh-token'
export const CURRENT_USER_KEY = 'comment-classifier-current-user'
