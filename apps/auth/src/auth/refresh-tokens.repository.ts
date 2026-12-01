import { Injectable } from '@nestjs/common'
import { and, eq, isNull } from 'drizzle-orm'
import { DatabaseService } from '../db/database.service'
import { refreshTokens, type RefreshTokenRow } from '../db/schema'

export type NewRefreshToken = { userId: string; tokenHash: string; expiresAt: Date }

export abstract class RefreshTokensRepository {
  abstract create(token: NewRefreshToken): Promise<void>
  abstract findByHash(tokenHash: string): Promise<RefreshTokenRow | undefined>
  abstract revoke(id: string): Promise<void>
  abstract rotate(oldId: string, next: NewRefreshToken): Promise<boolean>
}

@Injectable()
export class DrizzleRefreshTokensRepository extends RefreshTokensRepository {
  constructor(private readonly database: DatabaseService) {
    super()
  }

  async create(token: NewRefreshToken): Promise<void> {
    await this.database.db.insert(refreshTokens).values(token)
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRow | undefined> {
    const [row] = await this.database.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
    return row
  }

  async revoke(id: string): Promise<void> {
    await this.database.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
  }

  async rotate(oldId: string, next: NewRefreshToken): Promise<boolean> {
    return this.database.db.transaction(async (tx) => {
      const revoked = await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.id, oldId), isNull(refreshTokens.revokedAt)))
        .returning({ id: refreshTokens.id })
      if (revoked.length === 0) {
        return false
      }
      await tx.insert(refreshTokens).values(next)
      return true
    })
  }
}
