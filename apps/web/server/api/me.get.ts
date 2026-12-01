export default defineEventHandler((event) => ({ user: requireUser(event) }))
