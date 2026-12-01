import type { LoanCalculation, ScheduleRow } from './types'

const BP_PER_MONTH_DIVISOR = 10_000 * 12

export function assertValidParams(amountKopecks: number, termMonths: number, rateBp: number): void {
  if (!Number.isSafeInteger(amountKopecks) || amountKopecks <= 0) {
    throw new RangeError('amountKopecks must be a positive integer')
  }
  if (!Number.isSafeInteger(termMonths) || termMonths < 1) {
    throw new RangeError('termMonths must be a positive integer')
  }
  if (!Number.isSafeInteger(rateBp) || rateBp < 0) {
    throw new RangeError('rateBp must be a non-negative integer')
  }
}

export function roundDiv(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator))
}

export function monthlyInterest(balance: number, rateBp: number): number {
  return roundDiv(balance * rateBp, BP_PER_MONTH_DIVISOR)
}

export function summarize(schedule: ScheduleRow[], amountKopecks: number): LoanCalculation {
  const first = schedule[0]
  const last = schedule[schedule.length - 1]
  if (!first || !last) {
    throw new RangeError('schedule must not be empty')
  }
  const totalPayment = schedule.reduce((sum, row) => sum + row.payment, 0)
  return {
    schedule,
    firstPayment: first.payment,
    lastPayment: last.payment,
    totalPayment,
    overpayment: totalPayment - amountKopecks,
  }
}
