import { Acme } from '@acme/sdk'

let client: Acme | undefined

/**
 * Handles `GET /api/catalog`: answers `{ data: Product[] }`, every product that is in stock.
 *
 * @returns The response.
 */
export async function catalog(): Promise<Response> {
  client ??= new Acme()
  const page = await client.products.list()
  return Response.json({ data: page.data.filter((product) => product.stock > 0) })
}
