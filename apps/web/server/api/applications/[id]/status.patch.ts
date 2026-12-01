import { z } from 'zod'
import { updateApplicationStatusSchema, type ApplicationDetailDto } from '@loanly/shared'
import { findApplication } from '../../../utils/applications'
import { eq, schema, useDb } from '../../../utils/db'

export default defineEventHandler(async (event): Promise<ApplicationDetailDto> => {
  const manager = requireManager(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))
  if (!id.success) {
    throw apiError(404, 'application_not_found', 'Application not found')
  }
  const { status } = parseOrThrow(updateApplicationStatusSchema, await readBody(event))

  await useDb().transaction(async (tx) => {
    const [current] = await tx
      .select({ status: schema.loanApplications.status })
      .from(schema.loanApplications)
      .where(eq(schema.loanApplications.id, id.data))
      .for('update')
    if (!current) {
      throw apiError(404, 'application_not_found', 'Application not found')
    }
    if (current.status === status) {
      throw apiError(409, 'status_unchanged', 'The application already has this status')
    }
    await tx
      .update(schema.loanApplications)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.loanApplications.id, id.data))
    await tx.insert(schema.applicationStatusHistory).values({
      applicationId: id.data,
      fromStatus: current.status,
      toStatus: status,
      changedBy: manager.id,
    })
  })

  const updated = await findApplication(id.data)
  if (!updated) {
    throw apiError(404, 'application_not_found', 'Application not found')
  }
  return updated
})
