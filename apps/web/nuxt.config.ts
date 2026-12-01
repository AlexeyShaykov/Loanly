import { existsSync } from 'node:fs'

if (existsSync('../../.env')) {
  process.loadEnvFile('../../.env')
}

const staticRoutes = ['/', '/rates']

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  buildDir: process.env.NUXT_BUILD_DIR ?? '.nuxt',
  modules: ['@pinia/nuxt', '@vueuse/nuxt'],
  css: ['~/assets/styles/main.scss'],
  components: [
    { path: '~/components', pathPrefix: false },
    { path: '~/features', pathPrefix: false },
  ],
  typescript: { strict: true, typeCheck: false },
  runtimeConfig: {
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    databaseUrl: process.env.DATABASE_URL ?? 'postgres://loanly:loanly@localhost:5433/loanly',
    authUrl: process.env.AUTH_URL ?? 'http://localhost:4000',
    public: { staticRoutes },
  },
  nitro: { prerender: { crawlLinks: false, routes: ['/'] } },
  routeRules: {
    '/': { prerender: true }, // SSG
    '/rates': { swr: 300 }, // на сервере, затем лежит в кеше и обновляется в фоне
  },
  hooks: {
    'pages:extend'(pages) {
      for (const page of pages) {
        const middleware = page.path.startsWith('/admin')
          ? ['auth', 'role']
          : page.path.startsWith('/dashboard')
            ? ['auth']
            : undefined
        if (middleware) {
          page.meta = { ...page.meta, middleware }
        }
      }
    },
  },
})
