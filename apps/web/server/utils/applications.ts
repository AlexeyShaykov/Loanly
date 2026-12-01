import type {
  ApplicationDetailDto,
  ApplicationDto,
  ApplicationHistoryEntry,
  ApplicationStatus,
} from '@loanly/shared'
import { and, desc, eq, schema, useDb } from './db'

type ApplicationRow = {
  application: typeof schema.loanApplications.$inferSelect
  productTitle: string
}

type HistoryRow = typeof schema.applicationStatusHistory.$inferSelect

const selection = {
  application: schema.loanApplications,
  productTitle: schema.loanProducts.title,
}

export function toApplicationDto({ application, productTitle }: ApplicationRow): ApplicationDto {
  return {
    id: application.id,
    userId: application.userId,
    productId: application.productId,
    productTitle,
    amountKopecks: application.amountKopecks,
    termMonths: application.termMonths,
    rateBp: application.rateBp,
    paymentType: application.paymentType,
    firstPaymentKopecks: application.firstPaymentKopecks,
    totalPaymentKopecks: application.totalPaymentKopecks,
    status: application.status,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  }
}

function toHistoryEntry(row: HistoryRow): ApplicationHistoryEntry {
  return {
    id: row.id,
    fromStatus: row.fromStatus,
    toStatus: row.toStatus,
    changedBy: row.changedBy,
    changedAt: row.changedAt.toISOString(),
  }
}

export async function listApplications(filter: {
  userId?: string
  status?: ApplicationStatus
}): Promise<ApplicationDto[]> {
  const conditions = [
    filter.userId ? eq(schema.loanApplications.userId, filter.userId) : undefined,
    filter.status ? eq(schema.loanApplications.status, filter.status) : undefined,
  ]
  const rows = await useDb()
    .select(selection)
    .from(schema.loanApplications)
    .innerJoin(schema.loanProducts, eq(schema.loanApplications.productId, schema.loanProducts.id))
    .where(and(...conditions))
    .orderBy(desc(schema.loanApplications.createdAt))
  return rows.map(toApplicationDto)
}

export async function findApplication(
  id: string,
  filter: { userId?: string } = {},
): Promise<ApplicationDetailDto | undefined> {
  const db = useDb()
  const [row] = await db
    .select(selection)
    .from(schema.loanApplications)
    .innerJoin(schema.loanProducts, eq(schema.loanApplications.productId, schema.loanProducts.id))
    .where(
      and(
        eq(schema.loanApplications.id, id),
        filter.userId ? eq(schema.loanApplications.userId, filter.userId) : undefined,
      ),
    )
  if (!row) {
    return undefined
  }
  const history = await db
    .select()
    .from(schema.applicationStatusHistory)
    .where(eq(schema.applicationStatusHistory.applicationId, id))
    .orderBy(schema.applicationStatusHistory.changedAt)
  return { ...toApplicationDto(row), history: history.map(toHistoryEntry) }
}
