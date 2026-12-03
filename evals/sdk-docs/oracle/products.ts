import { Acme, type Product } from '@acme/sdk'

/** Lists every product, page by page. */
export async function listProducts(): Promise<Product[]> {
  const acme = new Acme()
  const all: Product[] = []
  let cursor: string | undefined
  do {
    const page = await acme.products.list({ limit: 50, cursor })
    all.push(...page.data)
    cursor = page.nextCursor ?? undefined
  } while (cursor !== undefined)
  return all
}
