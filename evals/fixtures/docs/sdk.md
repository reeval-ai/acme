# @acme/sdk

`@acme/sdk` is the TypeScript client of the Acme commerce API. It covers the product catalog,
carts and orders. It sends requests with `fetch` and returns plain JSON objects.

## Install

```bash
npm install @acme/sdk
```

The package is ESM only and ships its own type declarations. It sends requests with the global
`fetch`, or with a `fetch` you pass (see [Configuration](#configuration)).

## Configuration

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()
```

With no options, the client reads two environment variables:

| Variable | Use | Default |
|---|---|---|
| `ACME_API_KEY` | The API key, sent as `Authorization: Bearer <key>` | None. The constructor throws without one |
| `ACME_BASE_URL` | The origin of the API | `http://localhost:8787` |

An empty variable counts as unset. You can also pass each setting to the constructor. An option
takes precedence over its variable.

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme({
  apiKey: process.env.ACME_API_KEY,
  baseUrl: process.env.ACME_BASE_URL,
  timeoutMs: 10_000,
})
console.log(await acme.products.get('prod_001'))
```

| Option | Type | Default |
|---|---|---|
| `apiKey` | `string` | `ACME_API_KEY` |
| `baseUrl` | `string` | `ACME_BASE_URL`, then `http://localhost:8787` |
| `fetch` | `typeof fetch` | The global `fetch` |
| `timeoutMs` | `number` | `30000`. `0` turns the timeout off |

The constructor checks its settings and throws a plain `Error` when one is wrong. It sends no
request. With no key, the message is:

```text
Acme needs an API key: pass `apiKey` or set ACME_API_KEY
```

It also throws when the key holds a character that an HTTP header cannot carry, when `baseUrl` is
not an `http` or `https` URL with no query or fragment, and when `timeoutMs` is not an integer
from 0 to 2147483647. A trailing `/` on `baseUrl` is removed.

Keys for the local emulator start with `acme_test_`. See [Local development](#local-development).

## Quick start

This script lists three products, puts two of one product in a new cart, and places an order.

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()

const { data: products } = await acme.products.list({ category: 'audio', limit: 3 })
console.log(products.map((product) => `${product.id} ${product.name}`))

const cart = await acme.carts.create()
await acme.carts.addItem(cart.id, { productId: 'prod_002', quantity: 2 })

const order = await acme.orders.create({
  cartId: cart.id,
  paymentToken: 'tok_ok',
})
console.log(order.id, order.status, order.totalCents)
```

Output, on a new key against the emulator:

```text
[
  'prod_001 Studio Headphones',
  'prod_002 Wireless Earbuds',
  'prod_003 Bluetooth Speaker'
]
order_0003 paid 15800
```

## Money

Every amount is an integer number of US cents. `priceCents: 12900` is $129.00. Do arithmetic on
the integers, and format only for display:

```ts
const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`
```

## Products

| Method | Returns |
|---|---|
| `acme.products.list(input?)` | `Page<Product>` |
| `acme.products.get(id)` | `Product` |

`list` takes these optional fields:

| Field | Meaning |
|---|---|
| `q` | Matches the name or the description, case-insensitive |
| `category` | One of `audio`, `computing`, `home` or `outdoors` |
| `limit` | Page size, 1 to 50. Default 10 |
| `cursor` | The `nextCursor` of the previous page. See [Pagination](#pagination) |

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()

const page = await acme.products.list({ q: 'usb', limit: 2 })
console.log(JSON.stringify(page, null, 2))

const product = await acme.products.get('prod_005')
console.log(product.name, product.priceCents, product.stock)
```

```text
{
  "data": [
    {
      "id": "prod_004",
      "name": "USB Microphone",
      "description": "Cardioid condenser microphone.",
      "category": "audio",
      "priceCents": 8900,
      "stock": 15
    },
    {
      "id": "prod_009",
      "name": "USB-C Hub",
      "description": "Seven ports, 100 W pass-through.",
      "category": "computing",
      "priceCents": 3900,
      "stock": 60
    }
  ],
  "nextCursor": "prod_009"
}
Vinyl Turntable 24900 0
```

`stock` is the quantity available now. `get` with an unknown id throws an `AcmeError` with code
`not_found`.

## Carts

A cart holds product lines. Prices are read from the catalog each time you read the cart.

| Method | Returns |
|---|---|
| `acme.carts.create()` | `Cart`, empty |
| `acme.carts.get(cartId)` | `Cart` |
| `acme.carts.addItem(cartId, { productId, quantity })` | `Cart` |
| `acme.carts.updateItem(cartId, productId, { quantity })` | `Cart` |
| `acme.carts.removeItem(cartId, productId)` | `Cart` |

- `addItem` adds to the quantity when the product is already in the cart.
- `updateItem` sets the quantity of a line that is in the cart.
- A line holds 1 to 99 of a product. To remove a line, call `removeItem`.
- Adding to a cart does not reserve stock. Stock is checked when the order is placed.

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()

const cart = await acme.carts.create()
await acme.carts.addItem(cart.id, { productId: 'prod_013', quantity: 1 })
await acme.carts.addItem(cart.id, { productId: 'prod_013', quantity: 1 })
await acme.carts.addItem(cart.id, { productId: 'prod_020', quantity: 5 })
await acme.carts.updateItem(cart.id, 'prod_020', { quantity: 3 })
await acme.carts.removeItem(cart.id, 'prod_013')
await acme.carts.addItem(cart.id, { productId: 'prod_014', quantity: 1 })

const current = await acme.carts.get(cart.id)
console.log(JSON.stringify(current, null, 2))
```

```text
{
  "id": "cart_0001",
  "items": [
    {
      "productId": "prod_020",
      "name": "Insulated Bottle",
      "unitPriceCents": 2900,
      "quantity": 3,
      "lineTotalCents": 8700
    },
    {
      "productId": "prod_014",
      "name": "Pour-Over Kettle",
      "unitPriceCents": 5500,
      "quantity": 1,
      "lineTotalCents": 5500
    }
  ],
  "subtotalCents": 14200,
  "createdAt": "2026-11-27T15:44:24.918Z",
  "updatedAt": "2026-11-27T15:44:24.930Z"
}
```

## Orders

| Method | Returns |
|---|---|
| `acme.orders.create({ cartId, paymentToken, couponCode?, idempotencyKey? })` | `Order` |
| `acme.orders.list(input?)` | `Page<Order>` |
| `acme.orders.get(orderId)` | `Order` |
| `acme.orders.cancel(orderId)` | `Order` |

### Place an order

`orders.create` takes one object:

| Field | Required | Meaning |
|---|---|---|
| `cartId` | Yes | The cart to check out |
| `paymentToken` | Yes | The payment token from your payment form |
| `couponCode` | No | A coupon code. Codes are case-sensitive |
| `idempotencyKey` | No | Makes the call safe to retry. See [Idempotency](#idempotency) |

On success the order is `paid`, the stock of each product goes down, and the cart is emptied. The
order keeps the items and prices of the cart at that moment.

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()

const cart = await acme.carts.create()
await acme.carts.addItem(cart.id, { productId: 'prod_004', quantity: 1 })
await acme.carts.addItem(cart.id, { productId: 'prod_020', quantity: 3 })

const order = await acme.orders.create({
  cartId: cart.id,
  paymentToken: 'tok_ok',
  couponCode: 'WELCOME10',
})
console.log(JSON.stringify(order, null, 2))

const after = await acme.carts.get(cart.id)
console.log(after.items.length)
```

```text
{
  "id": "order_0003",
  "cartId": "cart_0001",
  "status": "paid",
  "items": [
    {
      "productId": "prod_004",
      "name": "USB Microphone",
      "unitPriceCents": 8900,
      "quantity": 1,
      "lineTotalCents": 8900
    },
    {
      "productId": "prod_020",
      "name": "Insulated Bottle",
      "unitPriceCents": 2900,
      "quantity": 3,
      "lineTotalCents": 8700
    }
  ],
  "subtotalCents": 17600,
  "discountCents": 1760,
  "totalCents": 15840,
  "couponCode": "WELCOME10",
  "createdAt": "2026-11-27T15:44:25.027Z",
  "updatedAt": "2026-11-27T15:44:25.027Z"
}
0
```

`totalCents` is `subtotalCents` less `discountCents`. `couponCode` is `null` when no coupon was
used.

The checks run in this order, and the first one that fails decides the error: the cart exists
(`not_found`), it has items (`cart_empty`), each product has enough stock
(`insufficient_stock`), the coupon applies (`coupon_invalid`), and the payment succeeds
(`payment_declined`). A failed call changes nothing: the cart and the stock stay as they were.

### List, read and cancel orders

`orders.list` takes `status` (`paid`, `shipped` or `canceled`), `limit` and `cursor`. Orders come
in id order. `orders.cancel` cancels a `paid` order and returns its stock. A `shipped` or
`canceled` order cannot be canceled.

```ts
import { Acme } from '@acme/sdk'

const acme = new Acme()

const paid = await acme.orders.list({ status: 'paid' })
console.log(paid.data.map((order) => `${order.id} ${order.totalCents}`))

const order = await acme.orders.get('order_0002')
console.log(order.status, order.items.length, order.totalCents)

const canceled = await acme.orders.cancel('order_0001')
console.log(canceled.status)

const headphones = await acme.products.get('prod_001')
console.log(headphones.stock)
```

```text
[ 'order_0001 22700' ]
shipped 1 3500
canceled
25
```

## Idempotency

A network failure can hide the result of `orders.create`. The order may exist even though your
call threw. If you call again without protection, you can charge twice, or the second call fails
with `cart_empty` because the first one emptied the cart.

Pass `idempotencyKey` in the same object as the other fields. The SDK sends it as the
`Idempotency-Key` header. Make one key per purchase attempt, and send the same key on every retry
of that attempt.

```ts
import { randomUUID } from 'node:crypto'
import { Acme } from '@acme/sdk'

const acme = new Acme()

const cart = await acme.carts.create()
await acme.carts.addItem(cart.id, { productId: 'prod_007', quantity: 1 })

const input = {
  cartId: cart.id,
  paymentToken: 'tok_ok',
  idempotencyKey: `checkout-${randomUUID()}`,
}
const first = await acme.orders.create(input)
const retry = await acme.orders.create(input)

console.log(first.id, retry.id, first.createdAt === retry.createdAt)
```

```text
order_0003 order_0003 true
```

The rules:

- A key that already created an order returns that order and creates nothing. This holds even
  when the cart is now empty, and even when the other fields differ.
- A call that failed, such as a declined payment, records nothing. A later call with the same key
  is a new attempt.
- Keys are 1 to 255 characters. Each API key has its own set of idempotency keys.
- Without `idempotencyKey`, every successful call creates a new order.

## Errors

Every method returns a promise. It rejects with one of two error classes.

| Class | When | Fields |
|---|---|---|
| `AcmeError` | The API answered with an error | `code`, `status`, `message` |
| `AcmeConnectionError` | No usable answer arrived: the network failed, the request timed out, or the response was not an Acme response | `status` (the HTTP status when a response arrived, else `undefined`), `message`, `cause` |

Use `isAcmeError(error)` to narrow an `AcmeError`. It also works when two copies of the package
are installed, where `instanceof` can fail.

```ts
import { Acme, AcmeConnectionError, isAcmeError } from '@acme/sdk'

const acme = new Acme()

const cart = await acme.carts.create()
await acme.carts.addItem(cart.id, { productId: 'prod_001', quantity: 1 })

try {
  await acme.orders.create({ cartId: cart.id, paymentToken: 'tok_declined' })
} catch (error) {
  if (isAcmeError(error)) {
    console.log(error.code, error.status, error.message)
  } else if (error instanceof AcmeConnectionError) {
    console.log('no response from acme:', error.message)
  } else {
    throw error
  }
}
```

```text
payment_declined 402 The payment was declined
```

### Error codes

`code` is stable, so branch on it. `message` is for people and can change. `status` is the HTTP
status of the response.

| `code` | `status` | When |
|---|---|---|
| `unauthorized` | 401 | The API key is missing or invalid |
| `invalid_request` | 400 | An input fails validation, has an unknown field, or names an unknown cursor |
| `invalid_request` | 413 | The request body is larger than 64 KiB |
| `not_found` | 404 | An unknown product, cart, order or cart line |
| `insufficient_stock` | 409 | An order asks for more than the stock |
| `cart_empty` | 409 | An order for a cart with no items |
| `payment_declined` | 402 | The payment was declined |
| `coupon_invalid` | 422 | The coupon is unknown or expired, or the subtotal is below its minimum |
| `order_not_cancelable` | 409 | Canceling a `shipped` or `canceled` order |
| `internal_error` | 500 | An unexpected fault in the API |

Examples of messages:

```text
not_found 404 Cart cart_9999 not found
insufficient_stock 409 Only 0 of prod_005 in stock, 1 requested
coupon_invalid 422 Coupon SAVE5 needs a subtotal of at least 5000 cents
invalid_request 400 Unrecognized key: "sort"
```

The SDK sends each input object as it is. A field the API does not know, such as a misspelled
one, is refused with `invalid_request`. It is not dropped.

`AcmeError` also has `toEnvelope()`, which returns the body the API sent:
`{ error: { code, message } }`.

## Pagination

`products.list` and `orders.list` return one page:

```ts
interface Page<T> {
  data: T[]
  nextCursor: string | null
}
```

`nextCursor` is `null` on the last page. To read the next page, pass it back as `cursor`, with the
same filters. `products.list` refuses a cursor from a list with other filters with
`invalid_request`. Both lists refuse a cursor that is not an id of theirs.

```ts
import { Acme, type Product } from '@acme/sdk'

const acme = new Acme()

const all: Product[] = []
let cursor: string | undefined
do {
  const page = await acme.products.list({ limit: 50, cursor })
  all.push(...page.data)
  cursor = page.nextCursor ?? undefined
} while (cursor !== undefined)

console.log(all.length, all.at(-1)?.id)

const first = await acme.products.list()
console.log(first.data.length, first.nextCursor)
```

```text
24 prod_024
10 prod_010
```

## Timeouts

Each request, including its response body, may take `timeoutMs` milliseconds. The default is
30000. After that the call rejects with an `AcmeConnectionError`:

```text
GET http://127.0.0.1:61684/v1/products timed out after 1 ms
```

Set `timeoutMs: 0` to turn the timeout off. The SDK does not retry by itself. To retry
`orders.create` safely, use an [idempotency key](#idempotency).

When the server cannot be reached, the message names the request and the network error:

```text
GET http://127.0.0.1:65530/v1/products failed: fetch failed: connect ECONNREFUSED 127.0.0.1:65530
```

## Types

The package exports the types of every input and result: `Product`, `Cart`, `CartItem`, `Order`,
`OrderStatus`, `Page`, `CreateOrderInput`, `ProductListInput`, `OrderListInput`,
`AddCartItemInput`, `UpdateCartItemInput`, `ErrorCode` and `ErrorEnvelope`, among others.

```ts
import type { CreateOrderInput, Order } from '@acme/sdk'
```

## Local development

`@acme/server` is a local emulator of the Acme API. It needs no account and no network.

```bash
npm install --save-dev @acme/server
PORT=8787 npx acme-server
```

```text
acme-server listening on http://127.0.0.1:8787
```

- `PORT` sets the port. `PORT=0` picks a free port, which the line above then prints.
- The server listens on `127.0.0.1` unless `HOST` is set.
- It keeps its data in memory until it stops.

Point the SDK at it:

```bash
export ACME_BASE_URL=http://127.0.0.1:8787
export ACME_API_KEY=acme_test_me
```

Any key that starts with `acme_test_` works, with no signup. Each key has its own data, which
starts from the same seed. `acme.reset()` restores the seed data of the key and returns
`{ ok: true }`.

On a new key, ids are predictable: the first cart is `cart_0001` and the first new order is
`order_0003`. Timestamps come from the clock.

### Seed data

| Data | Values |
|---|---|
| Products | `prod_001` to `prod_024`, six in each category, in the order `audio`, `computing`, `home`, `outdoors`. `prod_005` and `prod_017` have no stock |
| Orders | `order_0001` is `paid` (22700 cents). `order_0002` is `shipped` (3500 cents) |
| Coupons | `WELCOME10`: 10% off, rounded down. `SAVE5`: 500 cents off a subtotal of at least 5000. `EXPIRED20`: expired |
| Payment tokens | `tok_declined` is declined. Any other token, such as `tok_ok`, succeeds |
