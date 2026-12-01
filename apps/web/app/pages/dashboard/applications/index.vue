<script setup lang="ts">
useSeoMeta({ title: 'Мои заявки — Loanly', robots: 'noindex' })

const { applications, loadStatus, error, refresh, statusFilter } = useApplicationList('own')
</script>

<template>
  <section>
    <h1>Мои заявки</h1>
    <div class="filter">
      <BaseSelect v-model="statusFilter" label="Статус" :options="STATUS_FILTER_OPTIONS" />
    </div>
    <p v-if="loadStatus === 'pending' && !applications" class="state-message">Загружаем заявки…</p>
    <div v-else-if="error" class="state-message state-message--error" role="alert">
      <p>Не удалось загрузить заявки.</p>
      <BaseButton variant="secondary" @click="refresh()">Повторить</BaseButton>
    </div>
    <div v-else-if="!applications?.length" class="state-message">
      <p>Заявок пока нет.</p>
      <NuxtLink to="/dashboard">Подобрать кредит</NuxtLink>
    </div>
    <div v-else class="card">
      <ApplicationsTable :applications="applications" />
    </div>
  </section>
</template>

<style scoped lang="scss">
.filter {
  max-width: 16rem;
  margin-bottom: var(--space-4);
}
</style>
