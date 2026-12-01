import type { ApplicationStatus } from './application'
import type { PaymentType } from './loan-params'

export type ApplicationDto = {
  id: string
  userId: string
  productId: string
  productTitle: string
  amountKopecks: number
  termMonths: number
  rateBp: number
  paymentType: PaymentType
  firstPaymentKopecks: number
  totalPaymentKopecks: number
  status: ApplicationStatus
  createdAt: string
  updatedAt: string
}

export type ApplicationHistoryEntry = {
  id: string
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  changedBy: string
  changedAt: string
}

export type ApplicationDetailDto = ApplicationDto & { history: ApplicationHistoryEntry[] }
