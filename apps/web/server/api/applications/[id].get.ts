import { z } from 'zod'
import type { ApplicationDetailDto } from '@loanly/shared'
import { findApplication } from '../../utils/applications'

export default defineEventHandler(async (event): Promise<ApplicationDetailDto> => {
  const user = requireUser(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))
  const notFound = apiError(404, 'application_not_found', 'Application not found')
  if (!id.success) {
    throw notFound
  }
  const application = await findApplication(
    id.data,
    user.role === 'manager' ? {} : { userId: user.id },
  )
  if (!application) {
    throw notFound
  }
  return application
})
