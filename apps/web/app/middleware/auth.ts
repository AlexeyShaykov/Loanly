import { REFRESH_TOKEN_COOKIE } from '@loanly/shared'

export default defineNuxtRouteMiddleware(async (to) => {
  const store = useAuthStore()
  if (!store.user) {
    await useAuth().fetchUser()
  }
  if (store.user) {
    return
  }
  if (import.meta.server && useCookie(REFRESH_TOKEN_COOKIE).value) {
    return
  }
  return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
})
