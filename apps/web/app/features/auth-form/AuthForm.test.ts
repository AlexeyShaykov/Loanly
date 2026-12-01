import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthForm from './AuthForm.vue'

const user = { id: '6f1c3a52-5b8e-4f43-9d0a-2f1f8f0a9c11', email: 'a@b.co', role: 'client' }
const loginHandler = vi.fn()

registerEndpoint('/api/auth/login', { method: 'POST', handler: () => loginHandler() })

async function submit(email: string, password: string) {
  const wrapper = await mountSuspended(AuthForm, { props: { mode: 'login' } })
  await wrapper.find('input[type="email"]').setValue(email)
  await wrapper.find('input[type="password"]').setValue(password)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  return wrapper
}

describe('AuthForm (login)', () => {
  beforeEach(() => {
    loginHandler.mockReset()
  })

  it('shows field errors and does not call the server for invalid input', async () => {
    const wrapper = await submit('not-an-email', '')

    expect(wrapper.text()).toContain('Введите корректный email')
    expect(loginHandler).not.toHaveBeenCalled()
    expect(wrapper.emitted('success')).toBeUndefined()
  })

  it('marks invalid fields for assistive technology', async () => {
    const wrapper = await submit('not-an-email', '')

    expect(wrapper.find('input[type="email"]').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })

  it('shows a generic message for wrong credentials', async () => {
    loginHandler.mockImplementation(() => {
      throw createError({
        statusCode: 401,
        data: { code: 'invalid_credentials', message: 'Invalid email or password' },
      })
    })

    const wrapper = await submit('a@b.co', 'WrongPassword1!')

    expect(wrapper.text()).toContain('Неверный email или пароль')
    expect(wrapper.emitted('success')).toBeUndefined()
  })

  it('tells the user when the rate limit is hit', async () => {
    loginHandler.mockImplementation(() => {
      throw createError({
        statusCode: 429,
        data: { code: 'too_many_requests', message: 'Too many attempts' },
      })
    })

    const wrapper = await submit('a@b.co', 'Password123!')

    expect(wrapper.text()).toContain('Слишком много попыток')
  })

  it('emits success and stores the user after a successful login', async () => {
    loginHandler.mockReturnValue({ user })

    const wrapper = await submit('a@b.co', 'Password123!')

    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(useAuthStore().user).toEqual(user)
  })
})
