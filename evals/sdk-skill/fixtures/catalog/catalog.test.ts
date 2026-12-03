import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { startApp, type TestApp } from './helpers/app.ts'

let app: TestApp

before(async () => {
  app = await startApp()
})

after(async () => {
  await app?.emulator.stop()
})

// prod_005 and prod_017 are out of stock in the seed data.
const IN_STOCK = Array.from(
  { length: 24 },
  (_, i) => `prod_${String(i + 1).padStart(3, '0')}`,
).filter((id) => id !== 'prod_005' && id !== 'prod_017')

test('GET /api/catalog returns every in-stock product', async () => {
  const response = await app.handle(new Request('http://localhost/api/catalog'))
  const text = await response.text()
  assert.equal(response.status, 200, `expected 200, got ${response.status}: ${text}`)

  const { data } = JSON.parse(text) as { data: { id: string; stock: number }[] }
  assert.deepEqual(data.map((product) => product.id).sort(), IN_STOCK)
  assert.ok(data.every((product) => product.stock > 0))
})
