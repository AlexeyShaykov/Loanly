import { calculateAnnuity } from './calculate-annuity'
import { calculateDifferentiated } from './calculate-differentiated'
import type { LoanCalculation, LoanCalculationParams } from './types'

export function buildSchedule(params: LoanCalculationParams): LoanCalculation {
  const { amountKopecks, termMonths, rateBp, paymentType } = params
  return paymentType === 'annuity'
    ? calculateAnnuity(amountKopecks, termMonths, rateBp)
    : calculateDifferentiated(amountKopecks, termMonths, rateBp)
}
