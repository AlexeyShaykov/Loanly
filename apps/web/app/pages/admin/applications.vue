<script setup lang="ts">
import type { ApplicationDto, ApplicationStatus } from '@loanly/shared'

useSeoMeta({ title: 'Заявки — админка Loanly', robots: 'noindex' })

const { applications, loadStatus, error, refresh, statusFilter } = useApplicationList('all')
const { updateStatus } = useApplicationActions()

const actionError = ref('')
const busyId = ref('')

const targets: { status: ApplicationStatus; label: string }[] = [
  { status: 'approved', label: 'Одобрить' },
  { status: 'rejected', label: 'Отклонить' },
  { status: 'pending', label: 'Вернуть на рассмотрение' },
]

function availableTargets(application: ApplicationDto) {
  return targets.filter((target) => target.status !== application.status)
}

async function onChangeStatus(application: ApplicationDto, status: ApplicationStatus) {
  actionError.value = ''
  busyId.value = application.id
  try {
    await updateStatus(application.id, status)
    await refresh()
  } catch (caught) {
    actionError.value = getApiError(caught).message
  } finally {
    busyId.value = ''
  }
}
</script>

<template>
  <section>
    <h1>Все заявки</h1>
    <div class="filter">
      <BaseSelect v-model="statusFilter" label="Статус" :options="STATUS_FILTER_OPTIONS" />
    </div>
    <p v-if="actionError" class="state-message state-message--error" role="alert">
      {{ actionError }}
    </p>
    <p v-if="loadStatus === 'pending' && !applications" class="state-message">Загружаем заявки…</p>
    <div v-else-if="error" class="state-message state-message--error" role="alert">
      <p>Не удалось загрузить заявки.</p>
      <BaseButton variant="secondary" @click="refresh()">Повторить</BaseButton>
    </div>
    <p v-else-if="!applications?.length" class="state-message">Заявок нет.</p>
    <div v-else class="card">
      <ApplicationsTable :applications="applications" show-user show-actions>
        <template #actions="{ application }">
          <div class="actions">
            <BaseButton
              v-for="target in availableTargets(application)"
              :key="target.status"
              variant="secondary"
              :loading="busyId === application.id"
              @click="onChangeStatus(application, target.status)"
            >
              {{ target.label }}
            </BaseButton>
          </div>
        </template>
      </ApplicationsTable>
    </div>
  </section>
</template>

<style scoped lang="scss">
.filter {
  max-width: 16rem;
  margin-bottom: var(--space-4);
}

.actions {
  display: flex;
  gap: var(--space-2);
}
</style>
