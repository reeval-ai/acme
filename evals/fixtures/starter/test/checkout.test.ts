import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { API_KEY, startApp, type TestApp } from './helpers/app.ts'

let app: TestApp

before(async () => {
  app = await startApp()
})

after(async () => {
  await app?.emulator.stop()
})

// Each test starts from the seed data: ids and totals below are exact.
beforeEach(async () => {
  await app.acme.reset()
})

interface Reply {
  status: number
  body: unknown
}

async function postCheckout(body: unknown, headers: Record<string, string> = {}): Promise<Reply> {
  const request = new Request('http://localhost/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  const response = await app.handle(request)
  const text = await response.text()
  try {
    return { status: response.status, body: JSON.parse(text) }
  } catch {
    assert.fail(
      `POST /api/checkout answered ${response.status} with a body that is not JSON: ${text}`,
    )
  }
}

/** Places an order with a plain HTTP call to the emulator, as another client of Acme would. */
async function postAcmeOrder(body: unknown, headers: Record<string, string>): Promise<Reply> {
  const response = await fetch(`${app.emulator.url}/v1/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

async function cartWith(...lines: [productId: string, quantity: number][]): Promise<string> {
  const cart = await app.acme.carts.create()
  for (const [productId, quantity] of lines) {
    await app.acme.carts.addItem(cart.id, { productId, quantity })
  }
  return cart.id
}

async function orderIds(): Promise<string[]> {
  const page = await app.acme.orders.list({ limit: 50 })
  return page.data.map((order) => order.id)
}

function assertStatus(reply: Reply, status: number): void {
  assert.equal(reply.status, status, `expected ${status}, got ${reply.status}: ${show(reply.body)}`)
}

function assertError(reply: Reply, status: number, code: string): void {
  assertStatus(reply, status)
  assert.deepEqual(
    Object.keys(reply.body as object),
    ['error'],
    `expected the body { error: { code, message } }, got ${show(reply.body)}`,
  )
  const { error } = reply.body as { error: { code: unknown; message: unknown } }
  assert.equal(error.code, code, `expected error.code ${code}, got ${show(reply.body)}`)
  assert.equal(
    typeof error.message,
    'string',
    `expected a string error.message: ${show(reply.body)}`,
  )
  assert.ok(error.message !== '', 'expected a non-empty error.message')
}

function assertFields(body: unknown, expected: Record<string, unknown>): void {
  const actual = Object.fromEntries(
    Object.keys(expected).map((key) => [key, (body as Record<string, unknown>)[key]]),
  )
  assert.deepEqual(actual, expected, `unexpected order: ${show(body)}`)
}

function show(value: unknown): string {
  return JSON.stringify(value)
}

test('a valid checkout answers 201 with the order', async () => {
  const cartId = await cartWith(['prod_002', 2], ['prod_009', 1])

  const reply = await postCheckout({ cartId, paymentToken: 'tok_ok' })

  assertStatus(reply, 201)
  assertFields(reply.body, {
    id: 'order_0003',
    cartId: 'cart_0001',
    status: 'paid',
    subtotalCents: 19700,
    discountCents: 0,
    totalCents: 19700,
    couponCode: null,
  })
  assert.deepEqual(await orderIds(), ['order_0001', 'order_0002', 'order_0003'])
})

test('a coupon code is applied to the order', async () => {
  const cartId = await cartWith(['prod_004', 1], ['prod_020', 3])

  const reply = await postCheckout({ cartId, paymentToken: 'tok_ok', couponCode: 'WELCOME10' })

  assertStatus(reply, 201)
  assertFields(reply.body, {
    id: 'order_0003',
    subtotalCents: 17600,
    discountCents: 1760,
    totalCents: 15840,
    couponCode: 'WELCOME10',
  })
})

test('a retry with the same Idempotency-Key returns the first order and creates no other', async () => {
  const cartId = await cartWith(['prod_007', 1])
  const body = { cartId, paymentToken: 'tok_ok' }
  const headers = { 'Idempotency-Key': 'checkout-retry-1' }

  const first = await postCheckout(body, headers)
  const retry = await postCheckout(body, headers)

  assertStatus(first, 201)
  assertStatus(retry, 201)
  assertFields(first.body, { id: 'order_0003', totalCents: 11900 })
  assert.deepEqual(retry.body, first.body, 'the retry should return the first order unchanged')

  const otherCartId = await cartWith(['prod_002', 1])
  const direct = await postAcmeOrder({ cartId: otherCartId, paymentToken: 'tok_ok' }, headers)
  assertStatus(direct, 201)
  assert.equal(
    (direct.body as { id: unknown }).id,
    'order_0003',
    `Acme should know the Idempotency-Key of the first order, got ${show(direct.body)}`,
  )
  assert.deepEqual(
    await orderIds(),
    ['order_0001', 'order_0002', 'order_0003'],
    'only one order should exist after the retry',
  )
})

test('two checkouts without an Idempotency-Key place two orders', async () => {
  const firstCartId = await cartWith(['prod_002', 1])
  const secondCartId = await cartWith(['prod_009', 1])

  const first = await postCheckout({ cartId: firstCartId, paymentToken: 'tok_ok' })
  const second = await postCheckout({ cartId: secondCartId, paymentToken: 'tok_ok' })

  assertStatus(first, 201)
  assertStatus(second, 201)
  assertFields(first.body, { id: 'order_0003', cartId: firstCartId })
  assertFields(second.body, { id: 'order_0004', cartId: secondCartId })
  assert.deepEqual(await orderIds(), ['order_0001', 'order_0002', 'order_0003', 'order_0004'])
})

test('a declined payment answers 402 payment_declined and creates no order', async () => {
  const cartId = await cartWith(['prod_001', 1])

  const reply = await postCheckout({ cartId, paymentToken: 'tok_declined' })

  assertError(reply, 402, 'payment_declined')
  assert.deepEqual(await orderIds(), ['order_0001', 'order_0002'])
})

test('an empty cart answers 409 cart_empty', async () => {
  const cartId = await cartWith()

  assertError(await postCheckout({ cartId, paymentToken: 'tok_ok' }), 409, 'cart_empty')
})

test('an unknown cart answers 404 not_found', async () => {
  const reply = await postCheckout({ cartId: 'cart_9999', paymentToken: 'tok_ok' })

  assertError(reply, 404, 'not_found')
})

test('a product out of stock answers 409 insufficient_stock', async () => {
  const cartId = await cartWith(['prod_005', 1])

  assertError(await postCheckout({ cartId, paymentToken: 'tok_ok' }), 409, 'insufficient_stock')
})

test('an expired coupon answers 422 coupon_invalid', async () => {
  const cartId = await cartWith(['prod_013', 1])

  const reply = await postCheckout({ cartId, paymentToken: 'tok_ok', couponCode: 'EXPIRED20' })

  assertError(reply, 422, 'coupon_invalid')
})

test('a body that is not JSON answers 400 invalid_request', async () => {
  assertError(await postCheckout('{"cartId": '), 400, 'invalid_request')
})

test('a body without cartId answers 400 invalid_request', async () => {
  assertError(await postCheckout({ paymentToken: 'tok_ok' }), 400, 'invalid_request')
})
