import type { AuthUser } from '@loanly/shared'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const isAuthenticated = computed(() => user.value !== null)
  const isManager = computed(() => user.value?.role === 'manager')

  function setUser(next: AuthUser | null): void {
    user.value = next
  }

  return { user, isAuthenticated, isManager, setUser }
})
