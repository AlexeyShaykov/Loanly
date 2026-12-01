import { assertValidParams, monthlyInterest, summarize } from './math'
import type { LoanCalculation, ScheduleRow } from './types'

export function calculateDifferentiated(
  amountKopecks: number,
  termMonths: number,
  rateBp: number,
): LoanCalculation {
  assertValidParams(amountKopecks, termMonths, rateBp)
  const principalPart = Math.floor(amountKopecks / termMonths)
  const schedule: ScheduleRow[] = []
  let balance = amountKopecks

  for (let month = 1; month <= termMonths; month += 1) {
    const interest = monthlyInterest(balance, rateBp)
    const principal = month === termMonths ? balance : principalPart
    balance -= principal
    schedule.push({ month, payment: principal + interest, principal, interest, balance })
  }

  return summarize(schedule, amountKopecks)
}
