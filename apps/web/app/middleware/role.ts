export default defineNuxtRouteMiddleware(() => {
  const store = useAuthStore()
  if (store.user && store.user.role !== 'manager') {
    return navigateTo('/dashboard')
  }
})
