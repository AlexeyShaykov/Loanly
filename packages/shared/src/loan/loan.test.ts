import { describe, expect, it } from 'vitest'
import { buildSchedule, calculateAnnuity, calculateDifferentiated } from './index'

const RUB = 100

describe('calculateAnnuity', () => {
  it('matches the known payment for 100 000 RUB, 12 months, 12%', () => {
    const result = calculateAnnuity(100_000 * RUB, 12, 1200)
    expect(result.schedule[0]?.payment).toBe(888_488)
    expect(result.firstPayment).toBe(888_488)
  })

  it('pays equal amounts except for the adjusted last payment', () => {
    const { schedule } = calculateAnnuity(250_000 * RUB, 24, 1850)
    const regular = schedule[0]?.payment ?? 0
    for (const row of schedule.slice(0, -1)) {
      expect(row.payment).toBe(regular)
    }
    const last = schedule[schedule.length - 1]
    expect(Math.abs((last?.payment ?? 0) - regular)).toBeLessThan(100)
  })

  it('shifts the payment composition from interest towards principal', () => {
    const { schedule } = calculateAnnuity(500_000 * RUB, 36, 1500)
    const first = schedule[0]
    const last = schedule[schedule.length - 1]
    expect(first && last && first.interest > last.interest).toBe(true)
    expect(first && last && first.principal < last.principal).toBe(true)
  })

  it('ends with a zero balance and repays exactly the borrowed amount', () => {
    const amount = 333_333 * RUB + 33
    const result = calculateAnnuity(amount, 17, 1749)
    expect(result.schedule[result.schedule.length - 1]?.balance).toBe(0)
    expect(result.schedule.reduce((sum, row) => sum + row.principal, 0)).toBe(amount)
    expect(result.totalPayment - result.overpayment).toBe(amount)
  })

  it('handles the shortest term of one month', () => {
    const result = calculateAnnuity(100_000 * RUB, 1, 1200)
    expect(result.schedule).toHaveLength(1)
    expect(result.schedule[0]).toEqual({
      month: 1,
      payment: 100_000 * RUB + 1_000 * RUB,
      principal: 100_000 * RUB,
      interest: 1_000 * RUB,
      balance: 0,
    })
  })

  it('handles the maximum amount and term without losing precision', () => {
    const amount = 5_000_000 * RUB
    const result = calculateAnnuity(amount, 84, 1490)
    expect(result.schedule).toHaveLength(84)
    expect(result.schedule[83]?.balance).toBe(0)
    expect(result.schedule.reduce((sum, row) => sum + row.principal, 0)).toBe(amount)
    expect(result.schedule.every((row) => Number.isInteger(row.payment))).toBe(true)
  })

  it('supports a zero rate', () => {
    const result = calculateAnnuity(120_000 * RUB, 12, 0)
    expect(result.overpayment).toBe(0)
    expect(result.firstPayment).toBe(10_000 * RUB)
  })
})

describe('calculateDifferentiated', () => {
  it('repays principal in equal parts and decreases payments', () => {
    const { schedule } = calculateDifferentiated(120_000 * RUB, 12, 1200)
    for (const row of schedule) {
      expect(row.principal).toBe(10_000 * RUB)
    }
    for (let i = 1; i < schedule.length; i += 1) {
      expect((schedule[i]?.payment ?? 0) <= (schedule[i - 1]?.payment ?? 0)).toBe(true)
    }
  })

  it('has the largest first payment: principal part plus interest on the full amount', () => {
    const result = calculateDifferentiated(120_000 * RUB, 12, 1200)
    expect(result.firstPayment).toBe(10_000 * RUB + 1_200 * RUB)
    expect(result.firstPayment).toBeGreaterThan(result.lastPayment)
  })

  it('puts the rounding remainder into the last payment and ends at zero', () => {
    const amount = 100_000 * RUB + 1
    const result = calculateDifferentiated(amount, 7, 1850)
    expect(result.schedule[6]?.balance).toBe(0)
    expect(result.schedule.reduce((sum, row) => sum + row.principal, 0)).toBe(amount)
  })

  it('yields a lower overpayment than the annuity for the same loan', () => {
    const annuity = calculateAnnuity(500_000 * RUB, 36, 1850)
    const differentiated = calculateDifferentiated(500_000 * RUB, 36, 1850)
    expect(differentiated.overpayment).toBeLessThan(annuity.overpayment)
  })
})

describe('buildSchedule', () => {
  const base = { amountKopecks: 200_000 * RUB, termMonths: 24, rateBp: 1500 }

  it('dispatches by payment type', () => {
    expect(buildSchedule({ ...base, paymentType: 'annuity' })).toEqual(
      calculateAnnuity(base.amountKopecks, base.termMonths, base.rateBp),
    )
    expect(buildSchedule({ ...base, paymentType: 'differentiated' })).toEqual(
      calculateDifferentiated(base.amountKopecks, base.termMonths, base.rateBp),
    )
  })

  it.each([
    { amountKopecks: 0, termMonths: 12, rateBp: 1000 },
    { amountKopecks: 1000.5, termMonths: 12, rateBp: 1000 },
    { amountKopecks: 100_000, termMonths: 0, rateBp: 1000 },
    { amountKopecks: 100_000, termMonths: 12, rateBp: -1 },
  ])('rejects invalid params %o', (params) => {
    expect(() => buildSchedule({ ...params, paymentType: 'annuity' })).toThrow(RangeError)
  })
})
