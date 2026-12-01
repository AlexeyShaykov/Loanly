import { z } from 'zod'

type ApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH'
  body?: Record<string, unknown>
  query?: Record<string, string | undefined>
}

const apiErrorSchema = z.object({ code: z.string(), message: z.string() })

const nestedApiErrorSchema = z.object({ data: apiErrorSchema })

const fetchErrorSchema = z.object({
  statusCode: z.number().optional(),
  data: z.unknown().optional(),
})

export type ApiError = z.infer<typeof apiErrorSchema>

export function getApiError(error: unknown): ApiError {
  const fetchError = fetchErrorSchema.safeParse(error)
  const body = fetchError.success ? fetchError.data.data : undefined
  const direct = apiErrorSchema.safeParse(body)
  if (direct.success) {
    return direct.data
  }
  const nested = nestedApiErrorSchema.safeParse(body)
  return nested.success ? nested.data.data : { code: 'unknown', message: 'Something went wrong' }
}

export function getStatusCode(error: unknown): number | undefined {
  const parsed = z.object({ statusCode: z.number() }).safeParse(error)
  return parsed.success ? parsed.data.statusCode : undefined
}

let refreshInFlight: Promise<boolean> | undefined

function refreshSession(): Promise<boolean> {
  refreshInFlight ??= $fetch('/api/auth/refresh', { method: 'POST' })
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = undefined
    })
  return refreshInFlight
}

export function useApi() {
  const requestFetch = useRequestFetch()

  return async function api<T>(url: string, options: ApiOptions = {}): Promise<T> {
    try {
      return await requestFetch<T>(url, options)
    } catch (error) {
      if (import.meta.server || getStatusCode(error) !== 401) {
        throw error
      }
      await refreshSession()
      return $fetch<T>(url, options)
    }
  }
}
