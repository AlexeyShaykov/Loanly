import type { LoanProduct } from '@loanly/shared'
import { beforeEach, describe, expect, it } from 'vitest'

const RUB = 100

const quick: LoanProduct = {
  id: '67e94b36-53da-49ee-b609-64ae77504748',
  title: 'Быстрый',
  rateBp: 1850,
  minAmount: 30_000 * RUB,
  maxAmount: 500_000 * RUB,
  amountStep: 5_000 * RUB,
  minTermMonths: 6,
  maxTermMonths: 36,
}

const large: LoanProduct = {
  id: 'e81a6e55-01dc-4350-8c29-cdbdc39039bb',
  title: 'Крупный',
  rateBp: 1490,
  minAmount: 500_000 * RUB,
  maxAmount: 5_000_000 * RUB,
  amountStep: 50_000 * RUB,
  minTermMonths: 24,
  maxTermMonths: 84,
}

describe('loan calculator store', () => {
  let store: ReturnType<typeof useLoanCalculatorStore>

  beforeEach(() => {
    store = useLoanCalculatorStore()
    store.$patch({ products: [], productId: null, paymentType: 'annuity' })
    store.setProducts([quick, large])
  })

  it('selects the first product and starts with a mid amount and a 12-month term', () => {
    expect(store.productId).toBe(quick.id)
    expect(store.termMonths).toBe(12)
    expect(store.amountKopecks).toBeGreaterThanOrEqual(quick.minAmount)
    expect(store.amountKopecks).toBeLessThanOrEqual(quick.maxAmount)
    expect((store.amountKopecks - quick.minAmount) % quick.amountStep).toBe(0)
  })

  it('clamps the amount to the product limits and snaps it to the step', () => {
    store.setAmount(1)
    expect(store.amountKopecks).toBe(quick.minAmount)
    store.setAmount(999_999_999 * RUB)
    expect(store.amountKopecks).toBe(quick.maxAmount)
    store.setAmount(103_000 * RUB)
    expect(store.amountKopecks).toBe(105_000 * RUB)
  })

  it('clamps the term to whole months inside the limits', () => {
    store.setTerm(1)
    expect(store.termMonths).toBe(6)
    store.setTerm(500)
    expect(store.termMonths).toBe(36)
    store.setTerm(17.4)
    expect(store.termMonths).toBe(17)
  })

  it('refits the values to the limits when the product changes', () => {
    store.setAmount(100_000 * RUB)
    store.setTerm(12)
    store.selectProduct(large.id)
    expect(store.amountKopecks).toBe(large.minAmount)
    expect(store.termMonths).toBe(large.minTermMonths)
  })

  it('recalculates the schedule when the parameters change', () => {
    store.setAmount(100_000 * RUB)
    store.setTerm(12)
    const shortTerm = store.calculation?.firstPayment ?? 0
    store.setTerm(24)
    const longTerm = store.calculation?.firstPayment ?? 0
    expect(longTerm).toBeLessThan(shortTerm)
    expect(store.calculation?.schedule).toHaveLength(24)
  })

  it('has no calculation without a product', () => {
    store.$patch({ products: [], productId: null })
    expect(store.calculation).toBeNull()
  })
})
