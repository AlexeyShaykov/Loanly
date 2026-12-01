<script setup lang="ts">
const store = useAuthStore()
const { logout } = useAuth()

async function onLogout() {
  await logout()
  await navigateTo('/')
}
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <div class="container layout__bar">
        <NuxtLink to="/" class="layout__logo">Loanly</NuxtLink>
        <nav class="layout__nav" aria-label="Основная навигация">
          <NuxtLink to="/rates">Тарифы</NuxtLink>
          <template v-if="store.isAuthenticated">
            <NuxtLink to="/dashboard">Калькулятор</NuxtLink>
            <NuxtLink to="/dashboard/applications">Мои заявки</NuxtLink>
            <NuxtLink v-if="store.isManager" to="/admin/applications">Админка</NuxtLink>
            <BaseButton variant="secondary" @click="onLogout">Выйти</BaseButton>
          </template>
          <template v-else>
            <NuxtLink to="/login">Войти</NuxtLink>
            <NuxtLink to="/register">Регистрация</NuxtLink>
          </template>
        </nav>
      </div>
    </header>
    <main class="container page">
      <slot />
    </main>
  </div>
</template>

<style scoped lang="scss">
.layout {
  &__header {
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
  }

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block: var(--space-3);
  }

  &__logo {
    font-size: var(--font-size-lg);
    font-weight: 800;
    text-decoration: none;
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
  }
}
</style>
