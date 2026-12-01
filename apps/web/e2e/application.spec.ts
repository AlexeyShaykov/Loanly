import { expect, test } from '@playwright/test'
import { login, register, submitApplication, uniqueEmail, waitForHydration } from './helpers'

test.describe('loan selection and application', () => {
  test('the calculator recalculates and the application appears in the list', async ({ page }) => {
    await register(page, uniqueEmail())
    await page.goto('/dashboard')
    await waitForHydration(page)

    await expect(page.getByText('Ежемесячный платёж')).toBeVisible()
    await page.getByLabel('Дифференцированный').check()
    await expect(page.getByText('Первый платёж')).toBeVisible()
    await expect(page.getByText('Последний платёж')).toBeVisible()

    const id = await submitApplication(page, { amount: '200000', differentiated: true })
    await expect(page.getByRole('heading', { name: /Заявка от/ })).toContainText('На рассмотрении')

    await page.goto('/dashboard/applications')
    const row = page.locator('tr', { has: page.locator(`a[href$="${id}"]`) })
    await expect(row).toContainText('На рассмотрении')
    await expect(row).toContainText('Дифференцированный')
    await expect(row).toContainText('200')
  })

  test('the list can be filtered by status', async ({ page }) => {
    await register(page, uniqueEmail())
    const id = await submitApplication(page)

    await page.goto('/dashboard/applications')
    await waitForHydration(page)
    await expect(page.locator(`a[href$="${id}"]`)).toBeVisible()

    await page.getByLabel('Статус').selectOption('approved')
    await expect(page.getByText('Заявок пока нет.')).toBeVisible()

    await page.getByLabel('Статус').selectOption('pending')
    await expect(page.locator(`a[href$="${id}"]`)).toBeVisible()
  })

  test('a new user sees an empty state', async ({ page }) => {
    await register(page, uniqueEmail())
    await page.goto('/dashboard/applications')

    await expect(page.getByText('Заявок пока нет.')).toBeVisible()
  })

  test('the application card shows the status history', async ({ page }) => {
    await register(page, uniqueEmail())
    await submitApplication(page)

    await expect(page.getByRole('heading', { name: 'История статусов' })).toBeVisible()
    await expect(page.locator('ol li')).toHaveCount(1)
  })

  test('a seeded client can log in and reach the calculator', async ({ page }) => {
    await login(page, 'client2@loanly.test')

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('slider', { name: 'Сумма кредита' })).toBeVisible()
  })
})
