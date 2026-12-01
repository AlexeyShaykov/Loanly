import { ConflictException, HttpException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppConfig } from '../config'
import type { RefreshTokenRow, UserRow } from '../db/schema'
import { UsersRepository, type NewUser } from '../users/users.repository'
import { AuthService } from './auth.service'
import { PasswordService } from './password.service'
import { RefreshTokensRepository, type NewRefreshToken } from './refresh-tokens.repository'

class InMemoryUsers extends UsersRepository {
  readonly rows: UserRow[] = []

  async findByEmail(email: string): Promise<UserRow | undefined> {
    return this.rows.find((row) => row.email === email)
  }

  async findById(id: string): Promise<UserRow | undefined> {
    return this.rows.find((row) => row.id === id)
  }

  async create(user: NewUser): Promise<UserRow | undefined> {
    if (this.rows.some((row) => row.email === user.email)) {
      return undefined
    }
    const row: UserRow = {
      id: crypto.randomUUID(),
      email: user.email,
      passwordHash: user.passwordHash,
      role: 'client',
      createdAt: new Date(),
    }
    this.rows.push(row)
    return row
  }
}

class InMemoryRefreshTokens extends RefreshTokensRepository {
  readonly rows: RefreshTokenRow[] = []

  async create(token: NewRefreshToken): Promise<void> {
    this.rows.push({ id: crypto.randomUUID(), revokedAt: null, ...token })
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRow | undefined> {
    return this.rows.find((row) => row.tokenHash === tokenHash)
  }

  async revoke(id: string): Promise<void> {
    const row = this.rows.find((item) => item.id === id)
    if (row && !row.revokedAt) {
      row.revokedAt = new Date()
    }
  }

  async rotate(oldId: string, next: NewRefreshToken): Promise<boolean> {
    const old = this.rows.find((item) => item.id === oldId)
    if (!old || old.revokedAt) {
      return false
    }
    old.revokedAt = new Date()
    await this.create(next)
    return true
  }
}

function responseOf(error: unknown): unknown {
  return error instanceof HttpException ? error.getResponse() : undefined
}

const credentials = { email: 'user@example.com', password: 'Password123!' }

describe('AuthService', () => {
  let users: InMemoryUsers
  let tokens: InMemoryRefreshTokens
  let jwt: JwtService
  let config: AppConfig
  let service: AuthService

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'test-access-secret'
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret'
    users = new InMemoryUsers()
    tokens = new InMemoryRefreshTokens()
    jwt = new JwtService()
    config = new AppConfig()
    service = new AuthService(users, tokens, new PasswordService(), jwt, config)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('register', () => {
    it('stores an argon2id hash instead of the password and returns a session', async () => {
      const session = await service.register(credentials)

      expect(session.user).toMatchObject({ email: credentials.email, role: 'client' })
      expect(users.rows[0]?.passwordHash).toMatch(/^\$argon2id\$/)
      expect(users.rows[0]?.passwordHash).not.toContain(credentials.password)
      expect(session.refreshToken).toBeTruthy()
    })

    it('issues an access token carrying the user id and role', async () => {
      const session = await service.register(credentials)
      const payload = await jwt.verifyAsync(session.accessToken, { secret: 'test-access-secret' })

      expect(payload).toMatchObject({
        sub: session.user.id,
        email: credentials.email,
        role: 'client',
      })
      expect(payload.exp - payload.iat).toBe(15 * 60)
    })

    it('rejects an already registered email', async () => {
      await service.register(credentials)
      await expect(service.register(credentials)).rejects.toBeInstanceOf(ConflictException)
    })

    it('stores only a hash of the refresh token', async () => {
      const session = await service.register(credentials)
      expect(tokens.rows).toHaveLength(1)
      expect(tokens.rows[0]?.tokenHash).not.toBe(session.refreshToken)
      expect(JSON.stringify(tokens.rows)).not.toContain(session.refreshToken)
    })
  })

  describe('login', () => {
    beforeEach(async () => {
      await service.register(credentials)
    })

    it('logs in with correct credentials', async () => {
      const session = await service.login(credentials)
      expect(session.user.email).toBe(credentials.email)
      expect(tokens.rows).toHaveLength(2)
    })

    it('gives the same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await service
        .login({ ...credentials, password: 'WrongPassword1!' })
        .catch((error: unknown) => error)
      const unknownEmail = await service
        .login({ email: 'nobody@example.com', password: credentials.password })
        .catch((error: unknown) => error)

      expect(wrongPassword).toBeInstanceOf(UnauthorizedException)
      expect(unknownEmail).toBeInstanceOf(UnauthorizedException)
      expect(responseOf(wrongPassword)).toEqual({
        code: 'invalid_credentials',
        message: 'Invalid email or password',
      })
      expect(responseOf(unknownEmail)).toEqual(responseOf(wrongPassword))
    })
  })

  describe('refresh token rotation', () => {
    it('issues a new refresh token and revokes the old one', async () => {
      const first = await service.register(credentials)
      const second = await service.refresh(first.refreshToken)

      expect(second.refreshToken).not.toBe(first.refreshToken)
      expect(second.user.id).toBe(first.user.id)
      expect(tokens.rows.filter((row) => row.revokedAt)).toHaveLength(1)
    })

    it('does not accept an already used refresh token', async () => {
      const first = await service.register(credentials)
      await service.refresh(first.refreshToken)

      await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
    })

    it('lets the rotated token be used again', async () => {
      const first = await service.register(credentials)
      const second = await service.refresh(first.refreshToken)
      await expect(service.refresh(second.refreshToken)).resolves.toBeDefined()
    })

    it('lets only one of two concurrent refreshes succeed', async () => {
      const first = await service.register(credentials)
      const results = await Promise.allSettled([
        service.refresh(first.refreshToken),
        service.refresh(first.refreshToken),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    })

    it('rejects an expired refresh token', async () => {
      vi.useFakeTimers()
      const first = await service.register(credentials)
      vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000 + 1000)

      await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
    })

    it('rejects a missing or unknown refresh token', async () => {
      await expect(service.refresh(undefined)).rejects.toBeInstanceOf(UnauthorizedException)
      await expect(service.refresh('garbage')).rejects.toBeInstanceOf(UnauthorizedException)
    })
  })

  describe('logout', () => {
    it('revokes the refresh token so it can no longer be used', async () => {
      const session = await service.register(credentials)
      await service.logout(session.refreshToken)

      await expect(service.refresh(session.refreshToken)).rejects.toBeInstanceOf(
        UnauthorizedException,
      )
    })

    it('is a no-op without a token', async () => {
      await expect(service.logout(undefined)).resolves.toBeUndefined()
    })
  })
})
