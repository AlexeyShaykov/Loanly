import { expect, type Page } from '@playwright/test'

export const SEED_PASSWORD = 'Password123!'

let counter = 0

export function uniqueEmail(): string {
  counter += 1
  return `user-${Date.now()}-${counter}-${Math.random().toString(36).slice(2, 7)}@e2e.loanly.test`
}

export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
}

export async function login(page: Page, email: string, password = SEED_PASSWORD): Promise<void> {
  await page.goto('/login')
  await waitForHydration(page)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Вход' }).click()
}

export async function register(page: Page, email: string, password = SEED_PASSWORD): Promise<void> {
  await page.goto('/register')
  await waitForHydration(page)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Пароль').fill(password)
  await page.getByRole('button', { name: 'Регистрация' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

export async function submitApplication(
  page: Page,
  options: { amount?: string; differentiated?: boolean } = {},
): Promise<string> {
  await page.goto('/dashboard')
  await waitForHydration(page)
  if (options.amount) {
    const amount = page.getByRole('textbox', { name: 'Сумма кредита' })
    await amount.fill(options.amount)
    await amount.blur()
  }
  if (options.differentiated) {
    await page.getByLabel('Дифференцированный').check()
  }
  await page.getByRole('button', { name: 'Отправить заявку' }).click()
  await expect(page.getByRole('status')).toContainText('Заявка отправлена')
  await page.getByRole('link', { name: 'Открыть заявку' }).click()
  await expect(page).toHaveURL(/\/dashboard\/applications\/[0-9a-f-]{36}$/)
  const id = page.url().split('/').pop()
  if (!id) {
    throw new Error('Application id is missing in the URL')
  }
  return id
}
