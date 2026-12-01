<script setup lang="ts">
type Option = { value: string; label: string }
type Props = { label: string; options: Option[] }

const props = defineProps<Props>()
const model = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="base-select">
    <label :for="id" class="base-select__label">{{ props.label }}</label>
    <select :id="id" v-model="model" class="base-select__field">
      <option v-for="option in props.options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </div>
</template>

<style scoped lang="scss">
.base-select {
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
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
  }
}
</style>
