<script setup lang="ts">
useSeoMeta({ title: 'Заявка — Loanly', robots: 'noindex' })

const route = useRoute()
const id = String(route.params.id)
const { data: application, status, error, refresh } = await useApplication(id)

const isNotFound = computed(() => error.value !== undefined && getStatusCode(error.value) === 404)

const details = computed(() => {
  const item = application.value
  if (!item) {
    return []
  }
  return [
    { label: 'Продукт', value: item.productTitle },
    { label: 'Сумма', value: formatRub(item.amountKopecks) },
    { label: 'Срок', value: formatTerm(item.termMonths) },
    { label: 'Ставка', value: `${formatRate(item.rateBp)} годовых` },
    { label: 'Тип платежа', value: PAYMENT_TYPE_LABELS[item.paymentType] },
    {
      label: item.paymentType === 'annuity' ? 'Ежемесячный платёж' : 'Первый платёж',
      value: formatRub(item.firstPaymentKopecks),
    },
    { label: 'Всего к выплате', value: formatRub(item.totalPaymentKopecks) },
  ]
})
</script>

<template>
  <section>
    <NuxtLink to="/dashboard/applications">← К списку заявок</NuxtLink>
    <p v-if="status === 'pending' && !application" class="state-message">Загружаем заявку…</p>
    <p v-else-if="isNotFound" class="state-message state-message--error" role="alert">
      Заявка не найдена.
    </p>
    <div v-else-if="error" class="state-message state-message--error" role="alert">
      <p>Не удалось загрузить заявку.</p>
      <BaseButton variant="secondary" @click="refresh()">Повторить</BaseButton>
    </div>
    <template v-else-if="application">
      <h1>
        Заявка от {{ formatDate(application.createdAt) }}
        <StatusBadge :status="application.status" />
      </h1>
      <div class="card">
        <dl class="details">
          <div v-for="item in details" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </div>
      <div class="card history">
        <h2>История статусов</h2>
        <ol>
          <li v-for="entry in application.history" :key="entry.id">
            <StatusBadge :status="entry.toStatus" />
            <span>{{ formatDate(entry.changedAt) }}</span>
          </li>
        </ol>
      </div>
    </template>
  </section>
</template>

<style scoped lang="scss">
.card {
  margin-top: var(--space-4);
}

.details {
  display: grid;
  gap: var(--space-3);
  margin: 0;

  @media (width >= 768px) {
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  }

  dt {
    color: var(--color-muted);
    font-size: var(--font-size-sm);
  }

  dd {
    margin: 0;
    font-weight: 600;
  }
}

.history ol {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }
}
</style>
