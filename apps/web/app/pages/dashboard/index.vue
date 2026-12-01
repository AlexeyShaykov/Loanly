<script setup lang="ts">
useSeoMeta({ title: 'Калькулятор — Loanly', robots: 'noindex' })

const route = useRoute()
const store = useLoanCalculatorStore()

const {
  data: products,
  status,
  error,
  refresh,
} = await useFetch('/api/loan-products', {
  key: 'loan-products',
})

watch(
  products,
  (list) => {
    if (list?.length) {
      const preferred = typeof route.query.product === 'string' ? route.query.product : undefined
      store.setProducts(list, preferred)
    }
  },
  { immediate: true },
)
</script>

<template>
  <section>
    <h1>Подбор кредита</h1>
    <p v-if="status === 'pending'" class="state-message">Загружаем параметры продуктов…</p>
    <div v-else-if="error" class="state-message state-message--error" role="alert">
      <p>Не удалось загрузить кредитные продукты.</p>
      <BaseButton variant="secondary" @click="refresh()">Повторить</BaseButton>
    </div>
    <p v-else-if="!products?.length" class="state-message">Пока нет доступных продуктов.</p>
    <div v-else class="stack">
      <LoanCalculator />
      <ApplicationForm />
    </div>
  </section>
</template>

<style scoped lang="scss">
.stack {
  display: grid;
  gap: var(--space-4);
}
</style>
