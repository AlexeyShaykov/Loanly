import { describe, expect, it } from 'vitest'
import {
  createApplicationSchema,
  isWithinProductLimits,
  listApplicationsQuerySchema,
  loginSchema,
  registerSchema,
  updateApplicationStatusSchema,
} from './index'

describe('registerSchema', () => {
  it('normalizes the email to trimmed lower-case', () => {
    const parsed = registerSchema.parse({ email: '  User@Example.COM ', password: 'Password123!' })
    expect(parsed.email).toBe('user@example.com')
  })

  it('rejects short passwords and malformed emails', () => {
    expect(registerSchema.safeParse({ email: 'a@b.co', password: 'short' }).success).toBe(false)
    expect(registerSchema.safeParse({ email: 'nope', password: 'Password123!' }).success).toBe(
      false,
    )
  })
})

describe('loginSchema', () => {
  it('requires a non-empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true)
  })
})

describe('createApplicationSchema', () => {
  const valid = {
    productId: '6f1c3a52-5b8e-4f43-9d0a-2f1f8f0a9c11',
    amountKopecks: 100_000_00,
    termMonths: 12,
    paymentType: 'annuity',
  }

  it('accepts a valid application', () => {
    expect(createApplicationSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    { amountKopecks: 10.5 },
    { amountKopecks: -1 },
    { termMonths: 0 },
    { paymentType: 'balloon' },
    { productId: 'not-a-uuid' },
  ])('rejects %o', (override) => {
    expect(createApplicationSchema.safeParse({ ...valid, ...override }).success).toBe(false)
  })
})

describe('status schemas', () => {
  it('validates status updates and list queries', () => {
    expect(updateApplicationStatusSchema.safeParse({ status: 'approved' }).success).toBe(true)
    expect(updateApplicationStatusSchema.safeParse({ status: 'done' }).success).toBe(false)
    expect(listApplicationsQuerySchema.safeParse({}).success).toBe(true)
    expect(listApplicationsQuerySchema.safeParse({ status: 'weird' }).success).toBe(false)
  })
})

describe('isWithinProductLimits', () => {
  const product = {
    id: '6f1c3a52-5b8e-4f43-9d0a-2f1f8f0a9c11',
    title: 'Test',
    rateBp: 1500,
    minAmount: 100_000_00,
    maxAmount: 500_000_00,
    amountStep: 10_000_00,
    minTermMonths: 6,
    maxTermMonths: 36,
  }

  it('accepts values on the step grid inside the limits, including the bounds', () => {
    expect(isWithinProductLimits(product, 100_000_00, 6)).toBe(true)
    expect(isWithinProductLimits(product, 500_000_00, 36)).toBe(true)
  })

  it.each([
    [90_000_00, 12],
    [510_000_00, 12],
    [105_000_00, 12],
    [200_000_00, 5],
    [200_000_00, 37],
  ])('rejects amount %i with term %i', (amount, term) => {
    expect(isWithinProductLimits(product, amount, term)).toBe(false)
  })
})
