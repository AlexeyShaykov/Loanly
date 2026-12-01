import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common'
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_TTL_SECONDS,
  loginSchema,
  registerSchema,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '@loanly/shared'
import type { CookieOptions, Request, Response } from 'express'
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard'
import { ZodValidationPipe } from '../common/zod-validation.pipe'
import { AppConfig } from '../config'
import { AuthService, type IssuedSession } from './auth.service'
import { JwtAuthGuard, type AuthenticatedRequest } from './jwt-auth.guard'

const REFRESH_COOKIE_PATH = '/'

@Controller('auth')
@UseGuards(RateLimitGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: AppConfig,
  ) {}

  @Post('register')
  @RateLimit()
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    return this.respondWithSession(res, await this.auth.register(body))
  }

  @Post('login')
  @HttpCode(200)
  @RateLimit()
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    return this.respondWithSession(res, await this.auth.login(body))
  }

  @Post('refresh')
  @HttpCode(200)
  @RateLimit()
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: AuthUser }> {
    const token: unknown = req.cookies?.[REFRESH_TOKEN_COOKIE]
    return this.respondWithSession(
      res,
      await this.auth.refresh(typeof token === 'string' ? token : undefined),
    )
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const token: unknown = req.cookies?.[REFRESH_TOKEN_COOKIE]
    await this.auth.logout(typeof token === 'string' ? token : undefined)
    res.clearCookie(ACCESS_TOKEN_COOKIE, this.cookieOptions('/'))
    res.clearCookie(REFRESH_TOKEN_COOKIE, this.cookieOptions(REFRESH_COOKIE_PATH))
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: AuthenticatedRequest): Promise<{ user: AuthUser }> {
    return { user: await this.auth.getUser(req.user.id) }
  }

  private respondWithSession(res: Response, session: IssuedSession): { user: AuthUser } {
    res.cookie(ACCESS_TOKEN_COOKIE, session.accessToken, {
      ...this.cookieOptions('/'),
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
    })
    res.cookie(REFRESH_TOKEN_COOKIE, session.refreshToken, {
      ...this.cookieOptions(REFRESH_COOKIE_PATH),
      maxAge: REFRESH_TOKEN_TTL_SECONDS * 1000,
    })
    return { user: session.user }
  }

  private cookieOptions(path: string): CookieOptions {
    return { httpOnly: true, sameSite: 'lax', secure: this.config.isProduction, path }
  }
}
