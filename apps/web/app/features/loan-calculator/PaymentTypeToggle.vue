<script setup lang="ts">
import type { PaymentType } from '@loanly/shared'

const model = defineModel<PaymentType>({ required: true })

const options: { value: PaymentType; label: string; hint: string }[] = [
  { value: 'annuity', label: 'Аннуитетный', hint: 'Платёж одинаковый каждый месяц' },
  { value: 'differentiated', label: 'Дифференцированный', hint: 'Платёж уменьшается со временем' },
]
</script>

<template>
  <fieldset class="toggle">
    <legend class="toggle__legend">Тип платежа</legend>
    <label v-for="option in options" :key="option.value" class="toggle__option">
      <input v-model="model" type="radio" name="payment-type" :value="option.value" />
      <span class="toggle__text">
        <span class="toggle__label">{{ option.label }}</span>
        <span class="toggle__hint">{{ option.hint }}</span>
      </span>
    </label>
  </fieldset>
</template>

<style scoped lang="scss">
.toggle {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: 0;

  @media (width >= 768px) {
    grid-template-columns: 1fr 1fr;
  }

  &__legend {
    margin-bottom: var(--space-2);
    padding: 0;
    font-weight: 600;
  }

  &__option {
    display: flex;
    gap: var(--space-3);
    align-items: flex-start;
    padding: var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    cursor: pointer;

    &:has(input:checked) {
      border-color: var(--color-primary);
      background: #eef2ff;
    }
  }

  &__text {
    display: flex;
    flex-direction: column;
  }

  &__label {
    font-weight: 600;
  }

  &__hint {
    color: var(--color-muted);
    font-size: var(--font-size-sm);
  }
}
</style>
