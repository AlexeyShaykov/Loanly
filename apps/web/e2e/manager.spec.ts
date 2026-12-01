import { expect, test } from '@playwright/test'
import { login, register, submitApplication, uniqueEmail, waitForHydration } from './helpers'

test.describe('manager workflow', () => {
  test('a manager approves an application and the client sees the new status and history', async ({
    browser,
  }) => {
    const clientContext = await browser.newContext()
    const clientPage = await clientContext.newPage()
    await register(clientPage, uniqueEmail())
    const id = await submitApplication(clientPage)

    const managerContext = await browser.newContext()
    const managerPage = await managerContext.newPage()
    await login(managerPage, 'manager@loanly.test')
    await expect(managerPage).toHaveURL(/\/dashboard$/)
    await managerPage.goto('/admin/applications')
    await waitForHydration(managerPage)

    const row = managerPage.locator('tr', { has: managerPage.locator(`a[href$="${id}"]`) })
    await expect(row).toContainText('На рассмотрении')
    await row.getByRole('button', { name: 'Одобрить' }).click()
    await expect(row).toContainText('Одобрена')

    await clientPage.reload()
    await expect(clientPage.getByRole('heading', { name: /Заявка от/ })).toContainText('Одобрена')
    await expect(clientPage.locator('ol li')).toHaveCount(2)

    await managerContext.close()
    await clientContext.close()
  })

  test('a manager can reject an application and filter by status', async ({ browser }) => {
    const clientContext = await browser.newContext()
    const clientPage = await clientContext.newPage()
    await register(clientPage, uniqueEmail())
    const id = await submitApplication(clientPage)

    const managerContext = await browser.newContext()
    const managerPage = await managerContext.newPage()
    await login(managerPage, 'manager@loanly.test')
    await expect(managerPage).toHaveURL(/\/dashboard$/)
    await managerPage.goto('/admin/applications')
    await waitForHydration(managerPage)

    const row = managerPage.locator('tr', { has: managerPage.locator(`a[href$="${id}"]`) })
    await row.getByRole('button', { name: 'Отклонить' }).click()
    await expect(row).toContainText('Отклонена')

    await managerPage.getByLabel('Статус').selectOption('rejected')
    await expect(managerPage.locator(`a[href$="${id}"]`)).toBeVisible()
    await managerPage.getByLabel('Статус').selectOption('approved')
    await expect(managerPage.locator(`a[href$="${id}"]`)).toHaveCount(0)

    await managerContext.close()
    await clientContext.close()
  })
})
