import { expect, test } from '@playwright/test'
import { SEED_PASSWORD, login, register, uniqueEmail, waitForHydration } from './helpers'

test.describe('registration and login', () => {
  test('a new user registers, logs out and logs back in', async ({ page }) => {
    const email = uniqueEmail()

    await register(page, email)
    await expect(page.getByRole('heading', { name: 'Подбор кредита' })).toBeVisible()

    await page.getByRole('button', { name: 'Выйти' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('link', { name: 'Войти' })).toBeVisible()

    await login(page, email)
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('wrong credentials show a generic error', async ({ page }) => {
    await login(page, 'client1@loanly.test', 'WrongPassword1!')

    await expect(page.getByRole('alert')).toContainText('Неверный email или пароль')
    await expect(page).toHaveURL(/\/login/)
  })

  test('an unknown email gets the same error as a wrong password', async ({ page }) => {
    await login(page, uniqueEmail(), SEED_PASSWORD)

    await expect(page.getByRole('alert')).toContainText('Неверный email или пароль')
  })

  test('registering an existing email is rejected', async ({ page }) => {
    await page.goto('/register')
    await waitForHydration(page)
    await page.getByLabel('Email').fill('client1@loanly.test')
    await page.getByLabel('Пароль').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Регистрация' }).click()

    await expect(page.getByRole('alert')).toContainText('уже зарегистрирован')
  })

  test('the session survives a reload and tokens are not readable from scripts', async ({
    page,
  }) => {
    await register(page, uniqueEmail())
    await page.reload()

    await expect(page.getByRole('heading', { name: 'Подбор кредита' })).toBeVisible()
    expect(await page.evaluate(() => document.cookie)).not.toContain('access_token')
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('token')
  })

  test('protected pages redirect anonymous visitors to the login page', async ({ page }) => {
    await page.goto('/dashboard/applications')

    await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)dashboard(%2F|\/)applications/)
  })

  test('after login the user returns to the page they asked for', async ({ page }) => {
    await page.goto('/dashboard/applications')
    await waitForHydration(page)
    await page.getByLabel('Email').fill('client1@loanly.test')
    await page.getByLabel('Пароль').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Вход' }).click()

    await expect(page).toHaveURL(/\/dashboard\/applications$/)
  })
})
