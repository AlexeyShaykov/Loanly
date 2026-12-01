<script setup lang="ts">
const store = useLoanCalculatorStore()

const productOptions = computed(() =>
  store.products.map((item) => ({
    value: item.id,
    label: `${item.title} — ${formatRate(item.rateBp)}`,
  })),
)

const productId = computed({
  get: () => store.productId ?? '',
  set: (value: string) => store.selectProduct(value),
})

const amountRub = computed({
  get: () => store.amountKopecks / 100,
  set: (value: number) => store.setAmount(Math.round(value * 100)),
})

const termMonths = computed({
  get: () => store.termMonths,
  set: (value: number) => store.setTerm(value),
})

const paymentType = computed({
  get: () => store.paymentType,
  set: (value) => store.setPaymentType(value),
})

const formatRubles = (rubles: number) => formatRub(rubles * 100)
</script>

<template>
  <div v-if="store.product && store.calculation" class="calculator">
    <section class="card calculator__controls">
      <h2>Параметры кредита</h2>
      <BaseSelect v-model="productId" label="Кредитный продукт" :options="productOptions" />
      <BaseSlider
        v-model="amountRub"
        label="Сумма кредита"
        :min="store.product.minAmount / 100"
        :max="store.product.maxAmount / 100"
        :step="store.product.amountStep / 100"
        :format="formatRubles"
      />
      <BaseSlider
        v-model="termMonths"
        label="Срок, месяцев"
        :min="store.product.minTermMonths"
        :max="store.product.maxTermMonths"
        :step="1"
        :format="formatTerm"
      />
      <PaymentTypeToggle v-model="paymentType" />
    </section>
    <section class="card">
      <h2>Результат</h2>
      <LoanSummary :calculation="store.calculation" :payment-type="store.paymentType" />
    </section>
    <section class="card">
      <ScheduleChart :schedule="store.calculation.schedule" />
    </section>
    <section class="card">
      <ScheduleTable :schedule="store.calculation.schedule" />
    </section>
  </div>
</template>

<style scoped lang="scss">
.calculator {
  display: grid;
  gap: var(--space-4);

  &__controls {
    display: grid;
    gap: var(--space-4);
  }
}
</style>
