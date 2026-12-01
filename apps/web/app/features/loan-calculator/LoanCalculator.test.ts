import type { LoanProduct } from '@loanly/shared'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoanCalculator from './LoanCalculator.vue'

vi.mock('vue-chartjs', () => ({
  Bar: { name: 'Bar', template: '<div data-test="chart" />' },
}))

const RUB = 100

const products: LoanProduct[] = [
  {
    id: '67e94b36-53da-49ee-b609-64ae77504748',
    title: 'Быстрый',
    rateBp: 1850,
    minAmount: 30_000 * RUB,
    maxAmount: 500_000 * RUB,
    amountStep: 5_000 * RUB,
    minTermMonths: 6,
    maxTermMonths: 36,
  },
  {
    id: 'e81a6e55-01dc-4350-8c29-cdbdc39039bb',
    title: 'Крупный',
    rateBp: 1490,
    minAmount: 500_000 * RUB,
    maxAmount: 5_000_000 * RUB,
    amountStep: 50_000 * RUB,
    minTermMonths: 24,
    maxTermMonths: 84,
  },
]

async function mountCalculator() {
  const store = useLoanCalculatorStore()
  store.$patch({ products: [], productId: null, paymentType: 'annuity' })
  store.setProducts(products)
  store.setAmount(100_000 * RUB)
  store.setTerm(12)
  return mountSuspended(LoanCalculator)
}

describe('LoanCalculator', () => {
  beforeEach(() => {
    useLoanCalculatorStore().$patch({ products: [], productId: null })
  })

  it('takes the slider limits from the product, not from constants', async () => {
    const wrapper = await mountCalculator()
    const [amountRange, termRange] = wrapper.findAll('input[type="range"]')

    expect(amountRange?.attributes()).toMatchObject({ min: '30000', max: '500000', step: '5000' })
    expect(termRange?.attributes()).toMatchObject({ min: '6', max: '36', step: '1' })
  })

  it('exposes the slider value as accessible text with the amount in roubles', async () => {
    const wrapper = await mountCalculator()
    const amountRange = wrapper.find('input[type="range"]')

    expect(amountRange.attributes('aria-valuetext')).toContain('₽')
    expect(amountRange.attributes('aria-valuetext')).toContain('100')
  })

  it('moves the slider when a value is typed into the field', async () => {
    const wrapper = await mountCalculator()
    const amountField = wrapper.find('input[type="text"]')

    await amountField.setValue('250000')
    await amountField.trigger('change')

    expect(wrapper.find<HTMLInputElement>('input[type="range"]').element.value).toBe('250000')
    expect(useLoanCalculatorStore().amountKopecks).toBe(250_000 * RUB)
  })

  it('updates the field when the slider moves', async () => {
    const wrapper = await mountCalculator()
    const amountRange = wrapper.find('input[type="range"]')

    await amountRange.setValue(300_000)

    expect(wrapper.find<HTMLInputElement>('input[type="text"]').element.value).toBe('300000')
  })

  it('keeps the typed value within the product limits', async () => {
    const wrapper = await mountCalculator()
    const amountField = wrapper.find<HTMLInputElement>('input[type="text"]')

    await amountField.setValue('99999999')
    await amountField.trigger('change')
    await nextTick()

    expect(amountField.element.value).toBe('500000')
  })

  it('switches between annuity and differentiated payment summaries', async () => {
    const wrapper = await mountCalculator()
    expect(wrapper.text()).toContain('Ежемесячный платёж')
    expect(wrapper.text()).not.toContain('Последний платёж')

    await wrapper.find('input[value="differentiated"]').setValue()

    expect(wrapper.text()).toContain('Первый платёж')
    expect(wrapper.text()).toContain('Последний платёж')
    expect(wrapper.text()).not.toContain('Ежемесячный платёж')
  })

  it('recalculates the result when the term changes', async () => {
    const wrapper = await mountCalculator()
    const before = wrapper.find('.summary').text()

    await wrapper.findAll('input[type="range"]')[1]?.setValue(24)

    expect(wrapper.find('.summary').text()).not.toBe(before)
  })

  it('shows the schedule page by page', async () => {
    const wrapper = await mountCalculator()
    await wrapper.findAll('input[type="range"]')[1]?.setValue(30)

    expect(wrapper.findAll('tbody tr')).toHaveLength(12)
    expect(wrapper.text()).toContain('Страница 1 из 3')

    const next = wrapper.findAll('.pager button')[1]
    await next?.trigger('click')

    expect(wrapper.text()).toContain('Страница 2 из 3')
    expect(wrapper.find('tbody tr td').text()).toBe('13')
  })

  it('renders the stacked chart', async () => {
    const wrapper = await mountCalculator()
    expect(wrapper.find('[data-test="chart"]').exists()).toBe(true)
  })

  it('refits the sliders when another product is chosen', async () => {
    const wrapper = await mountCalculator()

    await wrapper.find('select').setValue(products[1]?.id)

    expect(wrapper.find('input[type="range"]').attributes('min')).toBe('500000')
    expect(useLoanCalculatorStore().termMonths).toBe(24)
  })
})
