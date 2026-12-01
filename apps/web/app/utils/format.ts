const rubFormatter = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
const percentFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

export function formatRub(kopecks: number): string {
  return rubFormatter.format(kopecks / 100)
}

export function formatRate(rateBp: number): string {
  return `${percentFormatter.format(rateBp / 100)}%`
}

export function formatTerm(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts: string[] = []
  if (years > 0) {
    parts.push(`${years} ${pluralize(years, ['год', 'года', 'лет'])}`)
  }
  if (rest > 0) {
    parts.push(`${rest} мес.`)
  }
  return parts.join(' ')
}

function pluralize(count: number, forms: [string, string, string]): string {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) {
    return forms[2]
  }
  if (mod10 === 1) {
    return forms[0]
  }
  return mod10 >= 2 && mod10 <= 4 ? forms[1] : forms[2]
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
}
