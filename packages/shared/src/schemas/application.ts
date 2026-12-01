import { z } from 'zod'
import { loanParamsSchema } from './loan-params'

export const applicationStatusSchema = z.enum(['pending', 'approved', 'rejected'])

export const createApplicationSchema = loanParamsSchema.extend({
  productId: z.uuid(),
})

export const updateApplicationStatusSchema = z.object({
  status: applicationStatusSchema,
})

export const listApplicationsQuerySchema = z.object({
  status: applicationStatusSchema.optional(),
  scope: z.enum(['own', 'all']).optional(),
})

export type ApplicationStatus = z.infer<typeof applicationStatusSchema>
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>
