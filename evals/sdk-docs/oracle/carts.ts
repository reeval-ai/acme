import { Acme, type Cart } from '@acme/sdk'

/** Creates a cart and adds each line to it. */
export async function createCart(lines: { productId: string; quantity: number }[]): Promise<Cart> {
  const acme = new Acme()
  const cart = await acme.carts.create()
  for (const line of lines) await acme.carts.addItem(cart.id, line)
  return acme.carts.get(cart.id)
}
