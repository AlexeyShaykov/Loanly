import type { PaymentType } from '../schemas/loan-params'

export type LoanCalculationParams = {
  amountKopecks: number
  termMonths: number
  rateBp: number
  paymentType: PaymentType
}

export type ScheduleRow = {
  month: number
  payment: number
  principal: number
  interest: number
  balance: number
}

export type LoanCalculation = {
  schedule: ScheduleRow[]
  firstPayment: number
  lastPayment: number
  totalPayment: number
  overpayment: number
}
