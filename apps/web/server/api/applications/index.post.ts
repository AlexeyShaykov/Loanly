import {
  buildSchedule,
  createApplicationSchema,
  isWithinProductLimits,
  type ApplicationDetailDto,
} from '@loanly/shared'
import { findApplication } from '../../utils/applications'
import { eq, schema, useDb } from '../../utils/db'

export default defineEventHandler(async (event): Promise<ApplicationDetailDto> => {
  const user = requireUser(event)
  const input = parseOrThrow(createApplicationSchema, await readBody(event))
  const db = useDb()

  const [product] = await db
    .select()
    .from(schema.loanProducts)
    .where(eq(schema.loanProducts.id, input.productId))
  if (!product) {
    throw apiError(404, 'product_not_found', 'Loan product not found')
  }
  if (!isWithinProductLimits(product, input.amountKopecks, input.termMonths)) {
    throw apiError(422, 'out_of_limits', 'Amount or term is outside the product limits')
  }

  const calculation = buildSchedule({
    amountKopecks: input.amountKopecks,
    termMonths: input.termMonths,
    rateBp: product.rateBp,
    paymentType: input.paymentType,
  })

  const applicationId = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.loanApplications)
      .values({
        userId: user.id,
        productId: product.id,
        amountKopecks: input.amountKopecks,
        termMonths: input.termMonths,
        rateBp: product.rateBp,
        paymentType: input.paymentType,
        firstPaymentKopecks: calculation.firstPayment,
        totalPaymentKopecks: calculation.totalPayment,
        status: 'pending',
      })
      .returning({ id: schema.loanApplications.id })
    if (!created) {
      throw apiError(500, 'create_failed', 'Could not create the application')
    }
    await tx.insert(schema.applicationStatusHistory).values({
      applicationId: created.id,
      fromStatus: null,
      toStatus: 'pending',
      changedBy: user.id,
    })
    return created.id
  })

  const created = await findApplication(applicationId, { userId: user.id })
  if (!created) {
    throw apiError(500, 'create_failed', 'Could not load the created application')
  }
  setResponseStatus(event, 201)
  return created
})
