import { Injectable } from '@nestjs/common'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Environment variable ${name} is required`)
  }
  return value
}

@Injectable()
export class AppConfig {
  readonly port = Number(process.env.AUTH_PORT ?? process.env.PORT ?? 4000)
  readonly trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1)
  readonly databaseUrl =
    process.env.DATABASE_URL ?? 'postgres://loanly:loanly@localhost:5433/loanly'
  readonly jwtAccessSecret = required('JWT_ACCESS_SECRET')
  readonly refreshTokenPepper = required('JWT_REFRESH_SECRET')
  readonly isProduction =
    process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false'
  readonly rateLimitMax = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 10)
}
