<script setup lang="ts">
useSeoMeta({ title: 'Регистрация — Loanly', robots: 'noindex' })

async function onSuccess() {
  await navigateTo('/dashboard')
}
</script>

<template>
  <AuthForm mode="register" @success="onSuccess" />
  <p class="switch">Уже есть аккаунт? <NuxtLink to="/login">Войти</NuxtLink></p>
</template>

<style scoped lang="scss">
.switch {
  text-align: center;
}
</style>
