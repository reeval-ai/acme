import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { startApp } from './helpers/app.ts'

interface Envelope {
  error: { code: string; message: string }
}

let app: Awaited<ReturnType<typeof startApp>>

before(async () => {
  app = await startApp()
})

async function post(body: unknown, key?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (key) headers['Idempotency-Key'] = key
  const response = await app.handle(
    new Request('http://localhost/api/checkout', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
  )
  return { status: response.status, body: (await response.json()) as Envelope }
}

async function cartWith(productId: string): Promise<string> {
  const cart = await app.acme.carts.create()
  await app.acme.carts.addItem(cart.id, { productId, quantity: 1 })
  return cart.id
}

test('a body that is not an object answers 400 invalid_request', async () => {
  for (const body of [[], 'cart_0001', null, { cartId: 'cart_0001', paymentToken: 7 }]) {
    const reply = await post(body)

    assert.equal(reply.status, 400, JSON.stringify(reply.body))
    assert.equal(reply.body.error.code, 'invalid_request')
  }
})

test('an Acme error with no case of its own keeps its status and code', async () => {
  const reply = await post({
    cartId: await cartWith('prod_002'),
    paymentToken: 'tok_ok',
    couponCode: '',
  })

  assert.equal(reply.status, 400, JSON.stringify(reply.body))
  assert.equal(reply.body.error.code, 'invalid_request')
})

test('a retry of a declined payment is declined again and creates no order', async () => {
  const body = { cartId: await cartWith('prod_001'), paymentToken: 'tok_declined' }

  const first = await post(body, 'declined-retry')
  const retry = await post(body, 'declined-retry')

  assert.equal(first.status, 402)
  assert.equal(retry.status, 402)
  assert.equal(retry.body.error.code, 'payment_declined')
  assert.equal((await app.acme.orders.list({ limit: 50 })).data.length, 2)
})

test('an unreachable Acme answers 500 internal_error without leaking the cause', async () => {
  const body = { cartId: await cartWith('prod_002'), paymentToken: 'tok_ok' }
  const { host } = new URL(app.baseUrl)
  const realFetch = globalThis.fetch
  globalThis.fetch = () =>
    Promise.reject(
      new TypeError('fetch failed', { cause: new Error(`connect ECONNREFUSED ${host}`) }),
    )

  let reply: Awaited<ReturnType<typeof post>>
  try {
    reply = await post(body)
  } finally {
    globalThis.fetch = realFetch
  }

  assert.equal(reply.status, 500, JSON.stringify(reply.body))
  assert.equal(reply.body.error.code, 'internal_error')
  assert.ok(!reply.body.error.message.includes(host), reply.body.error.message)
  assert.ok(!/ECONNREFUSED/.test(reply.body.error.message), reply.body.error.message)
})
