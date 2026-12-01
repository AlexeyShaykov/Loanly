import { Injectable } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { DatabaseService } from '../db/database.service'
import { users, type UserRow } from '../db/schema'

export type NewUser = { email: string; passwordHash: string }

export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<UserRow | undefined>
  abstract create(user: NewUser): Promise<UserRow | undefined>
  abstract findById(id: string): Promise<UserRow | undefined>
}

@Injectable()
export class DrizzleUsersRepository extends UsersRepository {
  constructor(private readonly database: DatabaseService) {
    super()
  }

  async findByEmail(email: string): Promise<UserRow | undefined> {
    const [row] = await this.database.db.select().from(users).where(eq(users.email, email))
    return row
  }

  async findById(id: string): Promise<UserRow | undefined> {
    const [row] = await this.database.db.select().from(users).where(eq(users.id, id))
    return row
  }

  async create(user: NewUser): Promise<UserRow | undefined> {
    const [row] = await this.database.db
      .insert(users)
      .values(user)
      .onConflictDoNothing({ target: users.email })
      .returning()
    return row
  }
}
