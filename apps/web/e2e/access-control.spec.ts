import { expect, test } from '@playwright/test'
import { login, register, submitApplication, uniqueEmail } from './helpers'

test.describe('access control', () => {
  test("a client cannot open someone else's application by id", async ({ browser }) => {
    const ownerContext = await browser.newContext()
    const ownerPage = await ownerContext.newPage()
    await register(ownerPage, uniqueEmail())
    const id = await submitApplication(ownerPage)

    const intruderContext = await browser.newContext()
    const intruderPage = await intruderContext.newPage()
    await register(intruderPage, uniqueEmail())

    await intruderPage.goto(`/dashboard/applications/${id}`)
    await expect(intruderPage.getByText('Заявка не найдена.')).toBeVisible()

    const apiResponse = await intruderPage.request.get(`/api/applications/${id}`)
    expect(apiResponse.status()).toBe(404)

    await ownerContext.close()
    await intruderContext.close()
  })

  test('applications of other clients are not listed', async ({ browser }) => {
    const ownerContext = await browser.newContext()
    const ownerPage = await ownerContext.newPage()
    await register(ownerPage, uniqueEmail())
    const id = await submitApplication(ownerPage)

    const otherContext = await browser.newContext()
    const otherPage = await otherContext.newPage()
    await register(otherPage, uniqueEmail())
    await otherPage.goto('/dashboard/applications')

    await expect(otherPage.getByText('Заявок пока нет.')).toBeVisible()
    await expect(otherPage.locator(`a[href$="${id}"]`)).toHaveCount(0)

    await ownerContext.close()
    await otherContext.close()
  })

  test('a client cannot use manager endpoints', async ({ page }) => {
    await register(page, uniqueEmail())
    const id = await submitApplication(page)

    const patch = await page.request.patch(`/api/applications/${id}/status`, {
      data: { status: 'approved' },
    })
    const listAll = await page.request.get('/api/applications?scope=all')

    expect(patch.status()).toBe(403)
    expect(listAll.status()).toBe(403)
  })

  test('a client is sent away from the admin page', async ({ page }) => {
    await register(page, uniqueEmail())
    await page.goto('/admin/applications')

    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('the API rejects anonymous requests', async ({ request }) => {
    expect((await request.get('/api/applications')).status()).toBe(401)
    expect((await request.post('/api/applications', { data: {} })).status()).toBe(401)
    expect((await request.get('/api/me')).status()).toBe(401)
  })

  test('the server recomputes amounts and ignores client-supplied totals', async ({ page }) => {
    await register(page, uniqueEmail())
    const products = await (await page.request.get('/api/loan-products')).json()
    const product = products[0]

    const response = await page.request.post('/api/applications', {
      data: {
        productId: product.id,
        amountKopecks: product.minAmount,
        termMonths: product.minTermMonths,
        paymentType: 'annuity',
        rateBp: 1,
        totalPaymentKopecks: 1,
        firstPaymentKopecks: 1,
      },
    })
    const created = await response.json()

    expect(response.status()).toBe(201)
    expect(created.rateBp).toBe(product.rateBp)
    expect(created.totalPaymentKopecks).toBeGreaterThan(product.minAmount)
    expect(created.firstPaymentKopecks).toBeGreaterThan(1)
  })

  test('the API rejects amounts outside the product limits', async ({ page }) => {
    await register(page, uniqueEmail())
    const [product] = await (await page.request.get('/api/loan-products')).json()

    const response = await page.request.post('/api/applications', {
      data: {
        productId: product.id,
        amountKopecks: product.maxAmount * 10,
        termMonths: product.minTermMonths,
        paymentType: 'annuity',
      },
    })

    expect(response.status()).toBe(422)
  })

  test('manager pages are reachable by the manager only', async ({ page }) => {
    await login(page, 'manager@loanly.test')
    await expect(page).toHaveURL(/\/dashboard$/)

    await page.goto('/admin/applications')

    await expect(page.getByRole('heading', { name: 'Все заявки' })).toBeVisible()
  })
})
