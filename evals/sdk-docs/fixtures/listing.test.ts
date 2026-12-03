import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { after, before, beforeEach, test } from 'node:test'
import { Acme } from '@acme/sdk'
import { type Emulator, startEmulator } from './helpers/emulator.ts'

const API_KEY = 'acme_test_listing'
const exists = (key: string) => existsSync(new URL(`../src/${key}.ts`, import.meta.url))

let emulator: Emulator
let acme: Acme

before(async () => {
  emulator = await startEmulator()
  process.env.ACME_BASE_URL = emulator.url
  process.env.ACME_API_KEY = API_KEY
  acme = new Acme({ apiKey: API_KEY, baseUrl: emulator.url })
})

after(async () => {
  await emulator?.stop()
})

beforeEach(async () => {
  await acme.reset()
})

test('a helper exists in src/', () => {
  assert.ok(
    ['products', 'orders', 'carts'].some(exists),
    'expected src/products.ts, src/orders.ts or src/carts.ts',
  )
})

test('listProducts returns every product across all pages', {
  skip: !exists('products'),
}, async () => {
  const { listProducts } = await import('../src/products.ts')
  const products = await listProducts()
  assert.deepEqual(
    products.map((product: { id: string }) => product.id),
    Array.from({ length: 24 }, (_, i) => `prod_${String(i + 1).padStart(3, '0')}`),
  )
})

test('listOrders returns the seed orders', { skip: !exists('orders') }, async () => {
  const { listOrders } = await import('../src/orders.ts')
  const orders = await listOrders()
  assert.deepEqual(
    orders.map((order: { id: string }) => order.id),
    ['order_0001', 'order_0002'],
  )
})

test('createCart puts every line in a new cart', { skip: !exists('carts') }, async () => {
  const { createCart } = await import('../src/carts.ts')
  const cart = await createCart([
    { productId: 'prod_013', quantity: 1 },
    { productId: 'prod_020', quantity: 3 },
  ])
  assert.equal(cart.id, 'cart_0001')
  const stored = await acme.carts.get(cart.id)
  assert.deepEqual(
    stored.items.map((item) => [item.productId, item.quantity]),
    [
      ['prod_013', 1],
      ['prod_020', 3],
    ],
  )
})
