import { describe, expect, it } from 'vitest'

const normalize = (value: string) => value.replace(/[  ]/g, ' ')

describe('formatRub', () => {
  it('formats kopecks as roubles with the ruble sign', () => {
    expect(normalize(formatRub(123_456_78))).toBe('123 456,78 ₽')
    expect(normalize(formatRub(0))).toBe('0,00 ₽')
  })
})

describe('formatRate', () => {
  it('converts basis points to percent', () => {
    expect(formatRate(1850)).toBe('18,5%')
    expect(formatRate(1200)).toBe('12%')
  })
})

describe('formatTerm', () => {
  it.each([
    [6, '6 мес.'],
    [12, '1 год'],
    [24, '2 года'],
    [60, '5 лет'],
    [18, '1 год 6 мес.'],
    [132, '11 лет'],
  ])('formats %i months as "%s"', (months, expected) => {
    expect(formatTerm(months)).toBe(expected)
  })
})
