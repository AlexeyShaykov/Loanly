import { buildSchedule, type LoanProduct, type PaymentType } from '@loanly/shared'

const DEFAULT_TERM_MONTHS = 12

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function snap(value: number, min: number, max: number, step: number): number {
  const snapped = min + Math.round((clamp(value, min, max) - min) / step) * step
  return Math.min(snapped, max)
}

export const useLoanCalculatorStore = defineStore('loanCalculator', () => {
  const products = ref<LoanProduct[]>([])
  const productId = ref<string | null>(null)
  const amountKopecks = ref(0)
  const termMonths = ref(0)
  const paymentType = ref<PaymentType>('annuity')

  const product = computed(() => products.value.find((item) => item.id === productId.value))

  const calculation = computed(() => {
    const current = product.value
    if (!current) {
      return null
    }
    return buildSchedule({
      amountKopecks: amountKopecks.value,
      termMonths: termMonths.value,
      rateBp: current.rateBp,
      paymentType: paymentType.value,
    })
  })

  function setAmount(value: number): void {
    const current = product.value
    if (current) {
      amountKopecks.value = snap(value, current.minAmount, current.maxAmount, current.amountStep)
    }
  }

  function setTerm(value: number): void {
    const current = product.value
    if (current) {
      termMonths.value = Math.round(clamp(value, current.minTermMonths, current.maxTermMonths))
    }
  }

  function selectProduct(id: string): void {
    const next = products.value.find((item) => item.id === id)
    if (!next) {
      return
    }
    const isFirstSelection = productId.value === null
    productId.value = next.id
    setAmount(isFirstSelection ? (next.minAmount + next.maxAmount) / 2 : amountKopecks.value)
    setTerm(isFirstSelection ? DEFAULT_TERM_MONTHS : termMonths.value)
  }

  function setProducts(list: LoanProduct[], preferredId?: string): void {
    products.value = list
    const target =
      list.find((item) => item.id === preferredId) ??
      list.find((item) => item.id === productId.value) ??
      list[0]
    if (target) {
      selectProduct(target.id)
    }
  }

  function setPaymentType(type: PaymentType): void {
    paymentType.value = type
  }

  return {
    products,
    productId,
    product,
    amountKopecks,
    termMonths,
    paymentType,
    calculation,
    setProducts,
    selectProduct,
    setAmount,
    setTerm,
    setPaymentType,
  }
})
