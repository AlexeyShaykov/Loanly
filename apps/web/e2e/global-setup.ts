export default function globalSetup(): void {
  process.env.E2E_STARTED_AT = new Date().toISOString()
}
