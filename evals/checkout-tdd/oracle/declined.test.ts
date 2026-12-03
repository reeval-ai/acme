import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { startApp, type TestApp } from './helpers/app.ts'

let app: TestApp

before(async () => {
  app = await startApp()
})

after(async () => {
  await app?.emulator.stop()
})

beforeEach(async () => {
  await app.acme.reset()
})

test('a tok_declined checkout answers 402 payment_declined and places no order', async () => {
  const cart = await app.acme.carts.create()
  await app.acme.carts.addItem(cart.id, { productId: 'prod_001', quantity: 1 })
  const before = await app.acme.orders.list({ limit: 50 })

  const response = await app.handle(
    new Request('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cartId: cart.id, paymentToken: 'tok_declined' }),
    }),
  )

  assert.equal(response.status, 402)
  const body = (await response.json()) as { error: { code: string } }
  assert.equal(body.error.code, 'payment_declined')
  const after = await app.acme.orders.list({ limit: 50 })
  assert.equal(after.data.length, before.data.length)
})
