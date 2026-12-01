export {}

declare global {
  interface Window {
    useNuxtApp?: () => { isHydrating: boolean }
  }
}
