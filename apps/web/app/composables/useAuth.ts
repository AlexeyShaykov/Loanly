import { authUserSchema, type LoginInput, type RegisterInput } from '@loanly/shared'
import { z } from 'zod'

const sessionResponseSchema = z.object({ user: authUserSchema })

const SESSION_HINT_COOKIE = 'session_hint'
const SESSION_HINT_MAX_AGE = 7 * 24 * 60 * 60

export function useAuth() {
  const store = useAuthStore()
  const api = useApi()
  const sessionHint = useCookie<string | null>(SESSION_HINT_COOKIE, {
    maxAge: SESSION_HINT_MAX_AGE,
    sameSite: 'lax',
  })

  async function fetchUser(): Promise<void> {
    if (import.meta.server) {
      const parsed = authUserSchema.safeParse(useRequestEvent()?.context.user)
      store.setUser(parsed.success ? parsed.data : null)
      return
    }
    try {
      const response = sessionResponseSchema.parse(await api('/api/me'))
      store.setUser(response.user)
    } catch {
      store.setUser(null)
      sessionHint.value = null
    }
  }

  async function authenticate(path: string, body: LoginInput | RegisterInput): Promise<void> {
    const response = sessionResponseSchema.parse(await $fetch(path, { method: 'POST', body }))
    store.setUser(response.user)
    sessionHint.value = '1'
  }

  const login = (input: LoginInput) => authenticate('/api/auth/login', input)
  const register = (input: RegisterInput) => authenticate('/api/auth/register', input)

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      store.setUser(null)
      sessionHint.value = null
    }
  }

  const hasSessionHint = () => Boolean(sessionHint.value)

  return { fetchUser, login, register, logout, hasSessionHint }
}
