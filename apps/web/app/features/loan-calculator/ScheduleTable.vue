<script setup lang="ts">
import type { ScheduleRow } from '@loanly/shared'

const PAGE_SIZE = 12

type Props = { schedule: ScheduleRow[] }

const props = defineProps<Props>()

const page = ref(1)

const pageCount = computed(() => Math.max(1, Math.ceil(props.schedule.length / PAGE_SIZE)))
const visibleRows = computed(() =>
  props.schedule.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const columns = [
  { key: 'month', label: 'Месяц' },
  { key: 'payment', label: 'Платёж', align: 'right' as const },
  { key: 'principal', label: 'Основной долг', align: 'right' as const },
  { key: 'interest', label: 'Проценты', align: 'right' as const },
  { key: 'balance', label: 'Остаток', align: 'right' as const },
]

watch(
  () => props.schedule.length,
  () => {
    page.value = Math.min(page.value, pageCount.value)
  },
)
</script>

<template>
  <section>
    <BaseTable
      :columns="columns"
      :rows="visibleRows"
      :row-key="(row) => row.month"
      caption="График платежей"
    >
      <template #cell-payment="{ row }">{{ formatRub(row.payment) }}</template>
      <template #cell-principal="{ row }">{{ formatRub(row.principal) }}</template>
      <template #cell-interest="{ row }">{{ formatRub(row.interest) }}</template>
      <template #cell-balance="{ row }">{{ formatRub(row.balance) }}</template>
    </BaseTable>
    <nav v-if="pageCount > 1" class="pager" aria-label="Страницы графика платежей">
      <BaseButton variant="secondary" :disabled="page <= 1" @click="page -= 1">Назад</BaseButton>
      <span>Страница {{ page }} из {{ pageCount }}</span>
      <BaseButton variant="secondary" :disabled="page >= pageCount" @click="page += 1">
        Вперёд
      </BaseButton>
    </nav>
  </section>
</template>

<style scoped lang="scss">
.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-3);
}
</style>
