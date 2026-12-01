import { Pool } from 'pg'

export default async function globalTeardown(): Promise<void> {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL ?? 'postgres://loanly:loanly@localhost:5433/loanly',
  })
  try {
    await pool.query(
      `delete from loan_applications
       where created_at >= $1
         and user_id in (select id from users where email like '%loanly.test')`,
      [process.env.E2E_STARTED_AT],
    )
    await pool.query(`delete from users where email like '%@e2e.loanly.test'`)
  } finally {
    await pool.end()
  }
}
