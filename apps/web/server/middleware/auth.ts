import { ACCESS_TOKEN_COOKIE, accessTokenPayloadSchema } from '@loanly/shared'
import { jwtVerify } from 'jose'

export default defineEventHandler(async (event) => {
  const token = getCookie(event, ACCESS_TOKEN_COOKIE)
  const secret = useRuntimeConfig(event).jwtAccessSecret
  if (!token || !secret) {
    return
  }
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    })
    const parsed = accessTokenPayloadSchema.safeParse(payload)
    if (parsed.success) {
      const { sub, email, role } = parsed.data
      event.context.user = { id: sub, email, role }
    }
  } catch {}
})
