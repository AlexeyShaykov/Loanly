<script setup lang="ts">
import type { ApplicationDto } from '@loanly/shared'

type Props = { applications: ApplicationDto[]; showUser?: boolean; showActions?: boolean }

const props = withDefaults(defineProps<Props>(), { showUser: false, showActions: false })

const columns = computed(() => [
  { key: 'createdAt', label: 'Дата' },
  ...(props.showUser ? [{ key: 'userId', label: 'Клиент' }] : []),
  { key: 'productTitle', label: 'Продукт' },
  { key: 'amountKopecks', label: 'Сумма', align: 'right' as const },
  { key: 'termMonths', label: 'Срок' },
  { key: 'paymentType', label: 'Тип платежа' },
  { key: 'status', label: 'Статус' },
  ...(props.showActions ? [{ key: 'actions', label: 'Действия' }] : []),
  { key: 'link', label: '' },
])
</script>

<template>
  <BaseTable
    :columns="columns"
    :rows="props.applications"
    :row-key="(row) => row.id"
    caption="Заявки"
  >
    <template #cell-createdAt="{ row }">{{ formatDate(row.createdAt) }}</template>
    <template #cell-userId="{ row }">{{ row.userId.slice(0, 8) }}</template>
    <template #cell-amountKopecks="{ row }">{{ formatRub(row.amountKopecks) }}</template>
    <template #cell-termMonths="{ row }">{{ formatTerm(row.termMonths) }}</template>
    <template #cell-paymentType="{ row }">{{ PAYMENT_TYPE_LABELS[row.paymentType] }}</template>
    <template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
    <template #cell-actions="{ row }"><slot name="actions" :application="row" /></template>
    <template #cell-link="{ row }">
      <NuxtLink :to="`/dashboard/applications/${row.id}`">Открыть</NuxtLink>
    </template>
  </BaseTable>
</template>
