import { listApplicationsQuerySchema, type ApplicationDto } from '@loanly/shared'
import { listApplications } from '../../utils/applications'

export default defineEventHandler(async (event): Promise<ApplicationDto[]> => {
  const user = requireUser(event)
  const query = parseOrThrow(listApplicationsQuerySchema, getQuery(event))

  if (query.scope === 'all') {
    requireManager(event)
    return listApplications({ status: query.status })
  }
  return listApplications({ userId: user.id, status: query.status })
})
