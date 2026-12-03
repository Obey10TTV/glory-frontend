import { getProducts } from '../api'

export const loadMarketCatalogue = async (market, signal) => {
  const params = { market, limit: 48 }
  const config = { timeout: 12000, signal }
  const { data } = await getProducts(params, config)
  const products = new Map((Array.isArray(data) ? data : (data.items || [])).map(product => [product._id, product]))
  for (let page = 2; page <= data.pagination?.pages; page++) {
    const result = await getProducts({ ...params, page }, config)
    for (const product of result.data.items || []) products.set(product._id, product)
  }
  return [...products.values()]
}
