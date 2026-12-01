import { bigint, index, integer, pgEnum, pgTable, timestamp, uuid, text } from 'drizzle-orm/pg-core'

export const paymentType = pgEnum('payment_type', ['annuity', 'differentiated'])
export const applicationStatus = pgEnum('application_status', ['pending', 'approved', 'rejected'])

const money = (name: string) => bigint(name, { mode: 'number' })

export const loanProducts = pgTable('loan_products', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  rateBp: integer('rate_bp').notNull(),
  minAmount: money('min_amount').notNull(),
  maxAmount: money('max_amount').notNull(),
  amountStep: money('amount_step').notNull(),
  minTermMonths: integer('min_term_months').notNull(),
  maxTermMonths: integer('max_term_months').notNull(),
})

export const loanApplications = pgTable(
  'loan_applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => loanProducts.id),
    amountKopecks: money('amount_kopecks').notNull(),
    termMonths: integer('term_months').notNull(),
    rateBp: integer('rate_bp').notNull(),
    paymentType: paymentType('payment_type').notNull(),
    firstPaymentKopecks: money('first_payment_kopecks').notNull(),
    totalPaymentKopecks: money('total_payment_kopecks').notNull(),
    status: applicationStatus('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('loan_applications_user_created_idx').on(table.userId, table.createdAt),
    index('loan_applications_status_idx').on(table.status),
  ],
)

export const applicationStatusHistory = pgTable('application_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id')
    .notNull()
    .references(() => loanApplications.id, { onDelete: 'cascade' }),
  fromStatus: applicationStatus('from_status'),
  toStatus: applicationStatus('to_status').notNull(),
  changedBy: uuid('changed_by').notNull(),
  changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
})
