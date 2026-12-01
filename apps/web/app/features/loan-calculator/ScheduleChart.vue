<script setup lang="ts">
import type { ScheduleRow } from '@loanly/shared'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Bar } from 'vue-chartjs'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

type Props = { schedule: ScheduleRow[] }

const props = defineProps<Props>()

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: props.schedule.map((row) => String(row.month)),
  datasets: [
    {
      label: 'Основной долг',
      data: props.schedule.map((row) => row.principal / 100),
      backgroundColor: '#3157d5',
    },
    {
      label: 'Проценты',
      data: props.schedule.map((row) => row.interest / 100),
      backgroundColor: '#f2a33a',
    },
  ],
}))

const chartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  scales: {
    x: { stacked: true, title: { display: true, text: 'Месяц' } },
    y: {
      stacked: true,
      ticks: { callback: (value) => formatRub(Math.round(Number(value) * 100)) },
    },
  },
  plugins: {
    tooltip: {
      callbacks: {
        label: (context) =>
          `${context.dataset.label ?? ''}: ${formatRub(Math.round((context.parsed.y ?? 0) * 100))}`,
      },
    },
  },
}
</script>

<template>
  <figure class="chart">
    <figcaption class="chart__caption">Состав платежей по месяцам</figcaption>
    <div
      class="chart__canvas"
      role="img"
      aria-label="Столбчатая диаграмма: доля основного долга и процентов в каждом ежемесячном платеже. Те же данные есть в таблице ниже."
    >
      <ClientOnly>
        <Bar :data="chartData" :options="chartOptions" />
      </ClientOnly>
    </div>
  </figure>
</template>

<style scoped lang="scss">
.chart {
  margin: 0;

  &__caption {
    margin-bottom: var(--space-2);
    font-weight: 600;
  }

  &__canvas {
    position: relative;
    height: 20rem;
  }
}
</style>
