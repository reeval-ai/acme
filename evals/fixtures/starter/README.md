# acme-starter

The backend of a small shop built on Acme, the commerce API. It talks to Acme through the
`@acme/sdk` package. `src/app.ts` exports `handle(request)`, a web-standard handler that routes
each request. `src/checkout.ts` handles `POST /api/checkout`.

## Develop

You need Node 22.16 or later.

```bash
npm install
npm test         # node --test on the TypeScript sources, no build step
```

The tests call the hosted Acme API at `https://acme-api.invertase.workers.dev`, or
`ACME_BASE_URL` when it is set. Each test file makes a new `acme_test_` key, so the tests need
network access but no account.

To call Acme yourself, point the SDK at it with two environment variables:

```bash
export ACME_BASE_URL=https://acme-api.invertase.workers.dev
export ACME_API_KEY=acme_test_me
```

Any key that starts with `acme_test_` works. Each key has its own data, which starts from the
same seed catalog and keeps its state between runs. `acme.reset()` restores the seed data.

## `POST /api/checkout`

Turns a cart into a paid order.

Request body, JSON:

```json
{ "cartId": "cart_0001", "paymentToken": "tok_ok", "couponCode": "WELCOME10" }
```

`couponCode` is optional. A client that retries sends the same `Idempotency-Key` header on each
try. A retry with a key that already placed an order returns that order and places no other.

Responses:

| Status | Body |
|---|---|
| 201 | The order, as JSON. A retry with the same `Idempotency-Key` also answers 201 with the first order |
| 400 | `invalid_request`: the body is not JSON, or `cartId` or `paymentToken` is missing |
| 4xx | An Acme error, with Acme's own status and code, such as 402 `payment_declined`, 404 `not_found`, 409 `cart_empty` or 422 `coupon_invalid` |
| 500 | `internal_error`: anything else |

Every error has this body:

```json
{ "error": { "code": "payment_declined", "message": "The payment was declined" } }
```
