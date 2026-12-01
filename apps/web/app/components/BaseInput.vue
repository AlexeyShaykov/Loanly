<script setup lang="ts">
type Props = {
  label: string
  type?: 'text' | 'email' | 'password' | 'number'
  error?: string
  autocomplete?: string
  min?: number
  max?: number
  step?: number
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  error: undefined,
  autocomplete: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
})
const model = defineModel<string | number>({ required: true })
const id = useId()
</script>

<template>
  <div class="base-input">
    <label :for="id" class="base-input__label">{{ props.label }}</label>
    <input
      :id="id"
      v-model="model"
      class="base-input__field"
      :type="props.type"
      :autocomplete="props.autocomplete"
      :min="props.min"
      :max="props.max"
      :step="props.step"
      :aria-invalid="props.error ? 'true' : undefined"
      :aria-describedby="props.error ? `${id}-error` : undefined"
    />
    <p v-if="props.error" :id="`${id}-error`" class="base-input__error" role="alert">
      {{ props.error }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.base-input {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  &__label {
    font-size: var(--font-size-sm);
    font-weight: 600;
  }

  &__field {
    min-height: 2.75rem;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    font: inherit;
    background: var(--color-surface);
    color: var(--color-text);
  }

  &__error {
    margin: 0;
    color: var(--color-danger);
    font-size: var(--font-size-sm);
  }
}
</style>
