import { z } from 'zod'

export const roleSchema = z.enum(['client', 'manager'])

export type Role = z.infer<typeof roleSchema>
