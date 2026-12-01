export default defineNuxtPlugin((nuxtApp) => {
  const store = useAuthStore()
  const { fetchUser, hasSessionHint } = useAuth()

  if (import.meta.server) {
    const { staticRoutes } = useRuntimeConfig().public
    if (staticRoutes.includes(useRequestURL().pathname)) {
      return
    }
    return fetchUser()
  }

  nuxtApp.hook('app:mounted', async () => {
    if (!store.user && hasSessionHint()) {
      await fetchUser()
    }
  })
})
