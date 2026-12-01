import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { AppConfig } from '../config'
import * as schema from './schema'

export type Database = NodePgDatabase<typeof schema>

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool
  readonly db: Database

  constructor(config: AppConfig) {
    this.pool = new Pool({ connectionString: config.databaseUrl })
    this.db = drizzle(this.pool, { schema })
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end()
  }
}
