export function apiError(statusCode: number, code: string, message: string) {
  return createError({ statusCode, message, data: { code, message } })
}
