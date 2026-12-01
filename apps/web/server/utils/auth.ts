import { authUserSchema, type AuthUser } from '@loanly/shared'
import type { H3Event } from 'h3'
import { apiError } from './errors'

export function requireUser(event: H3Event): AuthUser {
  const parsed = authUserSchema.safeParse(event.context.user)
  if (!parsed.success) {
    throw apiError(401, 'unauthorized', 'Unauthorized')
  }
  return parsed.data
}

export function requireManager(event: H3Event): AuthUser {
  const user = requireUser(event)
  if (user.role !== 'manager') {
    throw apiError(403, 'forbidden', 'Forbidden')
  }
  return user
}
