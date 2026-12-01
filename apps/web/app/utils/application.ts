import type { ApplicationStatus, PaymentType } from '@loanly/shared'

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'На рассмотрении',
  approved: 'Одобрена',
  rejected: 'Отклонена',
}

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  annuity: 'Аннуитетный',
  differentiated: 'Дифференцированный',
}

export const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Все статусы' },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
]
