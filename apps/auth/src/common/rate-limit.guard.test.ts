import { HttpException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppConfig } from '../config'
import { RateLimit, RateLimitGuard } from './rate-limit.guard'

class Routes {
  @RateLimit()
  limited(): void {}

  open(): void {}
}

function contextFor(handler: () => void, ip: string): ExecutionContextHost {
  return new ExecutionContextHost([{ ip, path: '/auth/login' }], Routes, handler)
}

function createGuard(max: number): RateLimitGuard {
  process.env.AUTH_RATE_LIMIT_MAX = String(max)
  return new RateLimitGuard(new Reflector(), new AppConfig())
}

describe('RateLimitGuard', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'test-access-secret'
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret'
  })

  it('blocks requests over the limit with 429', () => {
    const guard = createGuard(3)
    const context = contextFor(Routes.prototype.limited, '1.1.1.1')
    for (let i = 0; i < 3; i += 1) {
      expect(guard.canActivate(context)).toBe(true)
    }
    expect(() => guard.canActivate(context)).toThrow(HttpException)
  })

  it('counts clients separately', () => {
    const guard = createGuard(1)
    expect(guard.canActivate(contextFor(Routes.prototype.limited, '1.1.1.1'))).toBe(true)
    expect(guard.canActivate(contextFor(Routes.prototype.limited, '2.2.2.2'))).toBe(true)
  })

  it('ignores routes that are not rate limited', () => {
    const guard = createGuard(1)
    for (let i = 0; i < 5; i += 1) {
      expect(guard.canActivate(contextFor(Routes.prototype.open, '1.1.1.1'))).toBe(true)
    }
  })
})
