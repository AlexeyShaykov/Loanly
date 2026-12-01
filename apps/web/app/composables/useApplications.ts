import {
  applicationStatusSchema,
  type ApplicationDetailDto,
  type ApplicationDto,
  type ApplicationStatus,
  type CreateApplicationInput,
} from '@loanly/shared'

type ListScope = 'own' | 'all'

export function useApplicationActions() {
  const api = useApi()

  return {
    create: (input: CreateApplicationInput) =>
      api<ApplicationDetailDto>('/api/applications', { method: 'POST', body: input }),
    updateStatus: (id: string, status: ApplicationStatus) =>
      api<ApplicationDetailDto>(`/api/applications/${id}/status`, {
        method: 'PATCH',
        body: { status },
      }),
  }
}

export function useApplicationList(scope: ListScope) {
  const api = useApi()
  const statusFilter = ref('')

  const status = computed(() => {
    const parsed = applicationStatusSchema.safeParse(statusFilter.value)
    return parsed.success ? parsed.data : undefined
  })

  const {
    data,
    status: loadStatus,
    error,
    refresh,
  } = useAsyncData(
    () => `applications-${scope}-${status.value ?? 'all'}`,
    () => api<ApplicationDto[]>('/api/applications', { query: { scope, status: status.value } }),
    { server: false, watch: [status] },
  )

  return { applications: data, loadStatus, error, refresh, statusFilter }
}

export function useApplication(id: string) {
  const api = useApi()
  return useAsyncData(
    `application-${id}`,
    () => api<ApplicationDetailDto>(`/api/applications/${id}`),
    {
      server: false,
    },
  )
}
