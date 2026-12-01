import { createHmac, randomBytes } from 'node:crypto'
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  type AccessTokenPayload,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '@loanly/shared'
import { AppConfig } from '../config'
import type { UserRow } from '../db/schema'
import { UsersRepository } from '../users/users.repository'
import { PasswordService } from './password.service'
import { RefreshTokensRepository } from './refresh-tokens.repository'

export type IssuedSession = {
  user: AuthUser
  accessToken: string
  refreshToken: string
}

const invalidCredentials = () =>
  new UnauthorizedException({ code: 'invalid_credentials', message: 'Invalid email or password' })

const invalidRefreshToken = () =>
  new UnauthorizedException({ code: 'invalid_refresh_token', message: 'Session expired' })

@Injectable()
export class AuthService {
  private dummyHash: Promise<string> | undefined

  constructor(
    private readonly users: UsersRepository,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  async register(input: RegisterInput): Promise<IssuedSession> {
    const passwordHash = await this.passwords.hash(input.password)
    const user = await this.users.create({ email: input.email, passwordHash })
    if (!user) {
      throw new ConflictException({ code: 'email_taken', message: 'Email is already registered' })
    }
    return this.issueSession(user)
  }

  async login(input: LoginInput): Promise<IssuedSession> {
    const user = await this.users.findByEmail(input.email)
    const hash = user?.passwordHash ?? (await this.getDummyHash())
    const passwordMatches = await this.passwords.verify(hash, input.password)
    if (!user || !passwordMatches) {
      throw invalidCredentials()
    }
    return this.issueSession(user)
  }

  async refresh(rawToken: string | undefined): Promise<IssuedSession> {
    if (!rawToken) {
      throw invalidRefreshToken()
    }
    const stored = await this.refreshTokens.findByHash(this.hashRefreshToken(rawToken))
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() <= Date.now()) {
      throw invalidRefreshToken()
    }
    const user = await this.users.findById(stored.userId)
    if (!user) {
      throw invalidRefreshToken()
    }

    const next = this.generateRefreshToken()
    const rotated = await this.refreshTokens.rotate(stored.id, {
      userId: user.id,
      tokenHash: next.hash,
      expiresAt: next.expiresAt,
    })
    if (!rotated) {
      throw invalidRefreshToken()
    }
    return {
      user: toAuthUser(user),
      accessToken: await this.signAccessToken(user),
      refreshToken: next.raw,
    }
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return
    }
    const stored = await this.refreshTokens.findByHash(this.hashRefreshToken(rawToken))
    if (stored && !stored.revokedAt) {
      await this.refreshTokens.revoke(stored.id)
    }
  }

  async getUser(id: string): Promise<AuthUser> {
    const user = await this.users.findById(id)
    if (!user) {
      throw new UnauthorizedException({ code: 'unauthorized', message: 'Unauthorized' })
    }
    return toAuthUser(user)
  }

  private async issueSession(user: UserRow): Promise<IssuedSession> {
    const refresh = this.generateRefreshToken()
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: refresh.hash,
      expiresAt: refresh.expiresAt,
    })
    return {
      user: toAuthUser(user),
      accessToken: await this.signAccessToken(user),
      refreshToken: refresh.raw,
    }
  }

  private signAccessToken(user: UserRow): Promise<string> {
    const payload: AccessTokenPayload = { sub: user.id, email: user.email, role: user.role }
    return this.jwt.signAsync(payload, {
      secret: this.config.jwtAccessSecret,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    })
  }

  private generateRefreshToken(): { raw: string; hash: string; expiresAt: Date } {
    const raw = randomBytes(48).toString('base64url')
    return {
      raw,
      hash: this.hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    }
  }

  private hashRefreshToken(raw: string): string {
    return createHmac('sha256', this.config.refreshTokenPepper).update(raw).digest('hex')
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwords.hash(randomBytes(16).toString('hex'))
    return this.dummyHash
  }
}

function toAuthUser(user: UserRow): AuthUser {
  return { id: user.id, email: user.email, role: user.role }
}
