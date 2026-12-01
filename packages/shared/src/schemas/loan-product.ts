import { z } from 'zod'

export const loanProductSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  rateBp: z.number().int().nonnegative(),
  minAmount: z.number().int().positive(),
  maxAmount: z.number().int().positive(),
  amountStep: z.number().int().positive(),
  minTermMonths: z.number().int().positive(),
  maxTermMonths: z.number().int().positive(),
})

export type LoanProduct = z.infer<typeof loanProductSchema>

export function isWithinProductLimits(
  product: LoanProduct,
  amountKopecks: number,
  termMonths: number,
): boolean {
  return (
    amountKopecks >= product.minAmount &&
    amountKopecks <= product.maxAmount &&
    (amountKopecks - product.minAmount) % product.amountStep === 0 &&
    termMonths >= product.minTermMonths &&
    termMonths <= product.maxTermMonths
  )
}
