<script setup lang="ts">
useSeoMeta({ title: 'Вход — Loanly', robots: 'noindex' })

const route = useRoute()

function getRedirectTarget(): string {
  const redirect = route.query.redirect
  return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/dashboard'
}

async function onSuccess() {
  await navigateTo(getRedirectTarget())
}
</script>

<template>
  <AuthForm mode="login" @success="onSuccess" />
  <p class="switch">Нет аккаунта? <NuxtLink to="/register">Зарегистрироваться</NuxtLink></p>
</template>

<style scoped lang="scss">
.switch {
  text-align: center;
}
</style>
