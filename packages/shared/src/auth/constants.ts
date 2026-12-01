import { z } from 'zod'
import { roleSchema } from '../schemas/roles'

export const ACCESS_TOKEN_COOKIE = 'access_token'
export const REFRESH_TOKEN_COOKIE = 'refresh_token'
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60

export const accessTokenPayloadSchema = z.object({
  sub: z.uuid(),
  email: z.string(),
  role: roleSchema,
})

export const authUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  role: roleSchema,
})

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>
export type AuthUser = z.infer<typeof authUserSchema>

export type ApiErrorBody = { code: string; message: string }
