<script setup lang="ts">
type Props = {
  label: string
  min: number
  max: number
  step: number
  format: (value: number) => string
}

const props = defineProps<Props>()
const model = defineModel<number>({ required: true })
const id = useId()
const draft = ref(String(model.value))

async function commitDraft(): Promise<void> {
  const parsed = Number(draft.value.replace(/\s/g, '').replace(',', '.'))
  if (Number.isFinite(parsed)) {
    model.value = parsed
  }
  await nextTick()
  draft.value = String(model.value)
}

watch(model, (value) => {
  draft.value = String(value)
})
</script>

<template>
  <div class="base-slider">
    <div class="base-slider__head">
      <label :for="`${id}-number`" class="base-slider__label">{{ props.label }}</label>
      <input
        :id="`${id}-number`"
        v-model="draft"
        class="base-slider__number"
        type="text"
        inputmode="numeric"
        @change="commitDraft"
      />
    </div>
    <input
      v-model.number="model"
      class="base-slider__range"
      type="range"
      :aria-label="props.label"
      :min="props.min"
      :max="props.max"
      :step="props.step"
      :aria-valuetext="props.format(model)"
    />
    <div class="base-slider__bounds" aria-hidden="true">
      <span>{{ props.format(props.min) }}</span>
      <span>{{ props.format(props.max) }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.base-slider {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  &__label {
    font-weight: 600;
  }

  &__number {
    width: 9rem;
    min-height: 2.5rem;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    font: inherit;
    text-align: right;
  }

  &__range {
    width: 100%;
    accent-color: var(--color-primary);
  }

  &__bounds {
    display: flex;
    justify-content: space-between;
    color: var(--color-muted);
    font-size: var(--font-size-sm);
  }
}
</style>
