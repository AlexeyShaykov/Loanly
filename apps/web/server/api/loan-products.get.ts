import { schema, useDb } from '../utils/db'

export default defineCachedEventHandler(
  async () => {
    const products = await useDb().select().from(schema.loanProducts)
    return products.sort((a, b) => a.rateBp - b.rateBp)
  },
  { maxAge: 60, swr: true, name: 'loan-products' },
)
