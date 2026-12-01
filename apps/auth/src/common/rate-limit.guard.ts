import {
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Request } from 'express'
import { AppConfig } from '../config'

const RATE_LIMIT_KEY = 'rate-limit'
const WINDOW_MS = 60_000

export const RateLimit = () => SetMetadata(RATE_LIMIT_KEY, true)

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number[]>()

  constructor(
    private readonly reflector: Reflector,
    private readonly config: AppConfig,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (!this.reflector.get<boolean>(RATE_LIMIT_KEY, context.getHandler())) {
      return true
    }
    const request = context.switchToHttp().getRequest<Request>()
    const key = `${request.ip ?? 'unknown'}:${request.path}`
    const now = Date.now()
    const recent = (this.hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS)
    if (recent.length >= this.config.rateLimitMax) {
      this.hits.set(key, recent)
      throw new HttpException(
        { code: 'too_many_requests', message: 'Too many attempts, try again later' },
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }
    recent.push(now)
    this.hits.set(key, recent)
    return true
  }
}
