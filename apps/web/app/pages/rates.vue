<script setup lang="ts">
useSeoMeta({
  title: 'Тарифы — Loanly',
  description: 'Кредитные продукты Loanly: ставки, суммы и сроки.',
})

const {
  data: products,
  status,
  error,
  refresh,
} = await useFetch('/api/loan-products', {
  key: 'loan-products',
})
</script>

<template>
  <section>
    <h1>Кредитные продукты</h1>
    <p v-if="status === 'pending'" class="state-message">Загружаем тарифы…</p>
    <div v-else-if="error" class="state-message state-message--error" role="alert">
      <p>Не удалось загрузить тарифы.</p>
      <BaseButton variant="secondary" @click="refresh()">Повторить</BaseButton>
    </div>
    <p v-else-if="!products?.length" class="state-message">Пока нет доступных продуктов.</p>
    <div v-else class="rates">
      <article v-for="product in products" :key="product.id" class="card rates__item">
        <h2>{{ product.title }}</h2>
        <p class="rates__rate">от {{ formatRate(product.rateBp) }} годовых</p>
        <dl>
          <dt>Сумма</dt>
          <dd>{{ formatRub(product.minAmount) }} — {{ formatRub(product.maxAmount) }}</dd>
          <dt>Срок</dt>
          <dd>{{ formatTerm(product.minTermMonths) }} — {{ formatTerm(product.maxTermMonths) }}</dd>
        </dl>
        <NuxtLink :to="`/dashboard?product=${product.id}`">Рассчитать</NuxtLink>
      </article>
    </div>
  </section>
</template>

<style scoped lang="scss">
.rates {
  display: grid;
  gap: var(--space-4);

  @media (width >= 768px) {
    grid-template-columns: repeat(3, 1fr);
  }

  &__rate {
    color: var(--color-primary);
    font-size: var(--font-size-lg);
    font-weight: 700;
  }

  dl {
    margin: 0 0 var(--space-4);
  }

  dt {
    color: var(--color-muted);
    font-size: var(--font-size-sm);
  }

  dd {
    margin: 0 0 var(--space-2);
  }
}
</style>
