import { z } from 'zod'

export const paymentTypeSchema = z.enum(['annuity', 'differentiated'])

export const loanParamsSchema = z.object({
  amountKopecks: z.number().int().positive(),
  termMonths: z.number().int().min(1).max(600),
  paymentType: paymentTypeSchema,
})

export type PaymentType = z.infer<typeof paymentTypeSchema>
export type LoanParams = z.infer<typeof loanParamsSchema>
