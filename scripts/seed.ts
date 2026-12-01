import { existsSync } from 'node:fs'
import argon2 from 'argon2'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { users } from '../apps/auth/src/db/schema'
import { loanProducts } from '../apps/web/server/db/schema'

if (existsSync('.env')) {
  process.loadEnvFile('.env')
}

const SEED_PASSWORD = 'Password123!'
const RUB = 100

const SEED_USERS = [
  { email: 'client1@loanly.test', role: 'client' },
  { email: 'client2@loanly.test', role: 'client' },
  { email: 'manager@loanly.test', role: 'manager' },
] as const

const SEED_PRODUCTS = [
  {
    title: 'Выгодный',
    rateBp: 1250,
    minAmount: 100_000 * RUB,
    maxAmount: 1_000_000 * RUB,
    amountStep: 10_000 * RUB,
    minTermMonths: 12,
    maxTermMonths: 60,
  },
  {
    title: 'Быстрый',
    rateBp: 1850,
    minAmount: 30_000 * RUB,
    maxAmount: 500_000 * RUB,
    amountStep: 5_000 * RUB,
    minTermMonths: 6,
    maxTermMonths: 36,
  },
  {
    title: 'Крупный',
    rateBp: 1490,
    minAmount: 500_000 * RUB,
    maxAmount: 5_000_000 * RUB,
    amountStep: 50_000 * RUB,
    minTermMonths: 24,
    maxTermMonths: 84,
  },
]

async function main(): Promise<void> {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL ?? 'postgres://loanly:loanly@localhost:5433/loanly',
  })
  const db = drizzle(pool)

  const passwordHash = await argon2.hash(SEED_PASSWORD, { type: argon2.argon2id })
  await db
    .insert(users)
    .values(SEED_USERS.map((user) => ({ ...user, passwordHash })))
    .onConflictDoNothing({ target: users.email })

  const existingProducts = await db.select({ id: loanProducts.id }).from(loanProducts)
  if (existingProducts.length === 0) {
    await db.insert(loanProducts).values(SEED_PRODUCTS)
  }

  await pool.end()
}

void main()
