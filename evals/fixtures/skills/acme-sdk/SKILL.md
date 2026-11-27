---
name: acme-sdk
description: Write, fix or review TypeScript or JavaScript code that calls the Acme commerce API through @acme/sdk (products, carts, orders, payments, coupons). Load it before you call orders.create, handle Acme errors, page through lists, or run code against the local Acme emulator.
---

# Writing code with @acme/sdk

## Create the client

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme() // reads ACME_API_KEY and ACME_BASE_URL
```

- Options: `new Acme({ apiKey, baseUrl, fetch, timeoutMs })`. Each overrides its variable.
  `baseUrl` falls back to `http://localhost:8787`, `timeoutMs` to 30000 (0 turns it off).
- Without a key the constructor throws a plain `Error`. Create the client after the
  environment is loaded. Never hard-code keys.

## Operations

| Call | Returns |
|---|---|
| `acme.products.list({ q?, category?, limit?, cursor? })` | `{ data: Product[], nextCursor }` |
| `acme.products.get(id)` | `Product` |
| `acme.carts.create()` | `Cart` (empty) |
| `acme.carts.get(cartId)` | `Cart` |
| `acme.carts.addItem(cartId, { productId, quantity })` | `Cart`. Adds to an existing line |
| `acme.carts.updateItem(cartId, productId, { quantity })` | `Cart`. Sets the quantity |
| `acme.carts.removeItem(cartId, productId)` | `Cart` |
| `acme.orders.create({ cartId, paymentToken, couponCode?, idempotencyKey? })` | `Order` (`paid`) |
| `acme.orders.list({ status?, limit?, cursor? })` | `{ data: Order[], nextCursor }` |
| `acme.orders.get(orderId)` | `Order` |
| `acme.orders.cancel(orderId)` | `Order` (`canceled`). Only a `paid` order |
| `acme.reset()` | `{ ok: true }`. Restores the seed data of the key |

Inputs are sent as they are. An unknown or misspelled field fails with `invalid_request`.

## `orders.create` takes exactly one argument

Every option goes in the one object, `idempotencyKey` included. Do not copy the
`create(params, { idempotencyKey })` shape of other payment SDKs.

```ts
// Correct
const order = await acme.orders.create({
  cartId,
  paymentToken,
  couponCode, // optional
  idempotencyKey, // optional
})
```

```js
// Wrong: the second argument is ignored
const order = await acme.orders.create(
  { cartId, paymentToken },
  { idempotencyKey },
)
```

The wrong form fails quietly in JavaScript. The SDK never reads the second argument, so no
`Idempotency-Key` header is sent. The first call succeeds and empties the cart. A retry then
fails with `cart_empty` (409), or, with a new cart, places a second order. TypeScript reports
`Expected 1 arguments, but got 2`. Do not silence that error with a cast.

## Retry an order safely

Checkout empties the cart, so a plain retry never returns the first order. Use one
`idempotencyKey` per purchase and send the same key on every retry of it. A repeated key returns
the first order unchanged and creates nothing. A failed attempt, such as a declined payment,
stores nothing under its key.

```ts
import { randomUUID } from 'node:crypto'
import { Acme, AcmeConnectionError } from '@acme/sdk'

const acme = new Acme()

async function placeOrder(cartId: string, paymentToken: string) {
  const idempotencyKey = randomUUID()
  for (let attempt = 1; ; attempt++) {
    try {
      return await acme.orders.create({ cartId, paymentToken, idempotencyKey })
    } catch (error) {
      if (!(error instanceof AcmeConnectionError) || attempt === 3) throw error
    }
  }
}
```

When a key comes from upstream, such as a client's own retry key, pass that value through
instead of making a new one. Retry only `AcmeConnectionError`: an `AcmeError` is the API's
answer, and the same request gets the same answer.

## Handle errors

The SDK throws two classes:

- `AcmeError`: the API refused the call. It has `code` (stable, branch on it), `status` (the
  HTTP status), `message`, and `toEnvelope()`, which returns `{ error: { code, message } }`.
- `AcmeConnectionError`: no usable response (network failure, timeout, a body that is not an
  Acme response). `status` is set only when a response arrived.

Check with `isAcmeError(error)`, not `error.code` alone. Keep `code` and `status` when you pass a
failure on. Do not turn every error into a generic 500.

```ts
import { Acme, AcmeConnectionError, isAcmeError } from '@acme/sdk'

const acme = new Acme()

try {
  await acme.orders.cancel('order_0002')
} catch (error) {
  if (isAcmeError(error)) {
    console.log(error.status, JSON.stringify(error.toEnvelope()))
  } else if (error instanceof AcmeConnectionError) {
    console.log('Acme unreachable:', error.message)
  } else {
    throw error
  }
}
// 409 {"error":{"code":"order_not_cancelable","message":"Order order_0002 is shipped and cannot be canceled"}}
```

Codes and statuses: `invalid_request` 400 (413 for a body over 64 KiB), `unauthorized` 401,
`payment_declined` 402, `not_found` 404, `cart_empty` / `insufficient_stock` /
`order_not_cancelable` 409, `coupon_invalid` 422, `internal_error` 500.

## Lists, money and test values

- Lists return at most `limit` items (default 10, at most 50). Pass `nextCursor` back as
  `cursor`, with the same filters, until it is `null`. The first page is not the whole list.
- Every amount (`priceCents`, `subtotalCents`, `discountCents`, `totalCents`, ...) is integer
  cents in USD. Do not use floats. `totalCents` is `subtotalCents - discountCents`.
- Payment tokens: `tok_declined` is declined (402). Any other, such as `tok_ok`, succeeds.
- Coupons, case-sensitive: `WELCOME10` 10% off, rounded down. `SAVE5` 500 cents off a subtotal
  of at least 5000. `EXPIRED20` is expired (422).
- Products `prod_001` to `prod_024`. `prod_005` and `prod_017` have no stock (409).

## Run against the local emulator

```bash
PORT=8787 npx acme-server   # from @acme/server; prints: acme-server listening on http://127.0.0.1:8787
export ACME_BASE_URL=http://127.0.0.1:8787
export ACME_API_KEY=acme_test_dev
```

Any `acme_test_` key works. Each key has its own in-memory data from the same seed. A new key
starts at `cart_0001` and `order_0003`, and `acme.reset()` restores it. `PORT=0` picks a free
port and prints it.
