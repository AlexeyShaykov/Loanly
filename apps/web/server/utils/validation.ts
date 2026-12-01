import type { ZodType } from 'zod'
import { apiError } from './errors'

export function parseOrThrow<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw apiError(400, 'validation_error', result.error.issues[0]?.message ?? 'Invalid request')
  }
  return result.data
}
