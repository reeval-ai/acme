import { Acme, type Order } from '@acme/sdk'

/** Lists every order, page by page. */
export async function listOrders(): Promise<Order[]> {
  const acme = new Acme()
  const all: Order[] = []
  let cursor: string | undefined
  do {
    const page = await acme.orders.list({ limit: 50, cursor })
    all.push(...page.data)
    cursor = page.nextCursor ?? undefined
  } while (cursor !== undefined)
  return all
}
