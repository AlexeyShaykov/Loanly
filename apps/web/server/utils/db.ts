import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from '../db/schema'

export { and, desc, eq } from 'drizzle-orm'
export { schema }

export type Db = NodePgDatabase<typeof schema>

let instance: Db | undefined

export function useDb(): Db {
  instance ??= drizzle(new Pool({ connectionString: useRuntimeConfig().databaseUrl, max: 3 }), { schema })
  return instance
}
