import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ACCESS_TOKEN_COOKIE, accessTokenPayloadSchema, type AuthUser } from '@loanly/shared'
import type { Request } from 'express'
import { AppConfig } from '../config'

export type AuthenticatedRequest = Request & { user: AuthUser }

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const token: unknown = request.cookies?.[ACCESS_TOKEN_COOKIE]
    if (typeof token !== 'string') {
      throw new UnauthorizedException({ code: 'unauthorized', message: 'Unauthorized' })
    }
    try {
      const payload = accessTokenPayloadSchema.parse(
        await this.jwt.verifyAsync(token, { secret: this.config.jwtAccessSecret }),
      )
      request.user = { id: payload.sub, email: payload.email, role: payload.role }
      return true
    } catch {
      throw new UnauthorizedException({ code: 'unauthorized', message: 'Unauthorized' })
    }
  }
}
