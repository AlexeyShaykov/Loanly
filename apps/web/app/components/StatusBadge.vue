<script setup lang="ts">
import type { ApplicationStatus } from '@loanly/shared'

type Props = { status: ApplicationStatus }

const props = defineProps<Props>()
</script>

<template>
  <span class="status-badge" :class="`status-badge--${props.status}`">{{
    STATUS_LABELS[props.status]
  }}</span>
</template>

<style scoped lang="scss">
.status-badge {
  display: inline-block;
  padding: 0.125rem var(--space-3);
  border-radius: 999px;
  font-size: var(--font-size-sm);
  font-weight: 600;
  white-space: nowrap;

  &--pending {
    background: #fdf1d8;
    color: #7a4f06;
  }

  &--approved {
    background: #d9f2e4;
    color: #115c34;
  }

  &--rejected {
    background: #fbdde0;
    color: #8f1d29;
  }
}
</style>
