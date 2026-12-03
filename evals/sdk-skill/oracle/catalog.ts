import { Acme, type Product } from '@acme/sdk'

let client: Acme | undefined

/**
 * Handles `GET /api/catalog`: answers `{ data: Product[] }`, every product that is in stock.
 *
 * @returns The response.
 */
export async function catalog(): Promise<Response> {
  client ??= new Acme()
  const data: Product[] = []
  let cursor: string | undefined
  do {
    const page = await client.products.list({ cursor })
    data.push(...page.data.filter((product) => product.stock > 0))
    cursor = page.nextCursor ?? undefined
  } while (cursor)
  return Response.json({ data })
}
