<script setup lang="ts" generic="Row extends object">
type Column = { key: string; label: string; align?: 'left' | 'right' }

type Props = {
  columns: Column[]
  rows: Row[]
  rowKey: (row: Row) => string | number
  caption?: string
}

const props = withDefaults(defineProps<Props>(), { caption: undefined })

function cellValue(row: Row, key: string): unknown {
  return Object.entries(row).find(([name]) => name === key)?.[1]
}
</script>

<template>
  <div class="base-table" tabindex="0" role="region" :aria-label="props.caption ?? 'Таблица'">
    <table>
      <caption v-if="props.caption" class="base-table__caption">
        {{
          props.caption
        }}
      </caption>
      <thead>
        <tr>
          <th
            v-for="column in props.columns"
            :key="column.key"
            scope="col"
            :class="{ 'base-table__right': column.align === 'right' }"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in props.rows" :key="props.rowKey(row)">
          <td
            v-for="column in props.columns"
            :key="column.key"
            :class="{ 'base-table__right': column.align === 'right' }"
          >
            <slot :name="`cell-${column.key}`" :row="row" :value="cellValue(row, column.key)">
              {{ cellValue(row, column.key) }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped lang="scss">
.base-table {
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
  }

  th,
  td {
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
    text-align: left;
    white-space: nowrap;
  }

  th {
    color: var(--color-muted);
    font-weight: 600;
  }

  &__caption {
    padding-bottom: var(--space-2);
    font-weight: 600;
    text-align: left;
  }

  &__right {
    text-align: right;
  }
}
</style>
