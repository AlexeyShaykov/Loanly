export default defineEventHandler((event) => {
  const path = getRouterParam(event, 'path') ?? ''
  const target = `${useRuntimeConfig(event).authUrl}/auth/${path}`
  return proxyRequest(event, target, {
    headers: { 'x-forwarded-for': getRequestIP(event, { xForwardedFor: true }) ?? '' },
  })
})
