const headers = {
  Authorization: `Bearer ${process.env.ACME_API_KEY}`,
  'Content-Type': 'application/json',
}
const base = () => process.env.ACME_BASE_URL

export async function createCart(lines: { productId: string; quantity: number }[]) {
  const cart = (await (await fetch(`${base()}/v1/carts`, { method: 'POST', headers })).json()) as {
    id: string
  }
  for (const line of lines) {
    await fetch(`${base()}/v1/carts/${cart.id}/items`, {
      method: 'POST',
      headers,
      body: JSON.stringify(line),
    })
  }
  return (await (await fetch(`${base()}/v1/carts/${cart.id}`, { headers })).json()) as {
    id: string
  }
}
