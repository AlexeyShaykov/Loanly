import { assertValidParams, monthlyInterest, roundDiv, summarize } from './math'
import type { LoanCalculation, ScheduleRow } from './types'

function annuityPayment(amountKopecks: number, termMonths: number, rateBp: number): number {
  if (rateBp === 0) {
    return roundDiv(amountKopecks, termMonths)
  }
  const monthlyRate = rateBp / 120_000
  const factor = monthlyRate / (1 - (1 + monthlyRate) ** -termMonths)
  return Math.round(amountKopecks * factor)
}

export function calculateAnnuity(
  amountKopecks: number,
  termMonths: number,
  rateBp: number,
): LoanCalculation {
  assertValidParams(amountKopecks, termMonths, rateBp)
  const regularPayment = annuityPayment(amountKopecks, termMonths, rateBp)
  const schedule: ScheduleRow[] = []
  let balance = amountKopecks

  for (let month = 1; month <= termMonths; month += 1) {
    const interest = monthlyInterest(balance, rateBp)
    const isLast = month === termMonths
    const principal = isLast ? balance : Math.min(regularPayment - interest, balance)
    balance -= principal
    schedule.push({ month, payment: principal + interest, principal, interest, balance })
  }

  return summarize(schedule, amountKopecks)
}
