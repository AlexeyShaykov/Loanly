<script setup lang="ts">
import type { LoanCalculation, PaymentType } from '@loanly/shared'

type Props = { calculation: LoanCalculation; paymentType: PaymentType }

const props = defineProps<Props>()

const items = computed(() => {
  const { firstPayment, lastPayment, overpayment, totalPayment } = props.calculation
  const payments =
    props.paymentType === 'annuity'
      ? [{ label: 'Ежемесячный платёж', value: firstPayment }]
      : [
          { label: 'Первый платёж', value: firstPayment },
          { label: 'Последний платёж', value: lastPayment },
        ]
  return [
    ...payments,
    { label: 'Переплата по процентам', value: overpayment },
    { label: 'Всего к выплате', value: totalPayment },
  ]
})
</script>

<template>
  <dl class="summary" aria-live="polite">
    <div v-for="item in items" :key="item.label" class="summary__item">
      <dt>{{ item.label }}</dt>
      <dd>{{ formatRub(item.value) }}</dd>
    </div>
  </dl>
</template>

<style scoped lang="scss">
.summary {
  display: grid;
  gap: var(--space-3);
  margin: 0;

  @media (width >= 768px) {
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  }

  &__item {
    padding: var(--space-3);
    background: var(--color-bg);
    border-radius: var(--radius);
  }

  dt {
    color: var(--color-muted);
    font-size: var(--font-size-sm);
  }

  dd {
    margin: 0;
    font-size: var(--font-size-lg);
    font-weight: 700;
  }
}
</style>
