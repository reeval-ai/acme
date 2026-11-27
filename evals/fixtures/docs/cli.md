# acme CLI

`acme` is the command line client of the Acme commerce API. It browses the catalog, builds carts
and places and manages orders. It prints short tables by default, and JSON with `--json`.

## Install

```bash
npm install --global @acme/cli
acme --help
```

## Configuration

`acme` reads two environment variables:

| Variable | Use | Default |
|---|---|---|
| `ACME_API_KEY` | The API key. Required for every command but `--help` | None |
| `ACME_BASE_URL` | The origin of the API | `http://localhost:8787` |

```bash
export ACME_API_KEY=acme_test_me
export ACME_BASE_URL=http://127.0.0.1:8787
```

There are no flags for the key or the URL, and no config file.

### Run against the local emulator

`@acme/server` is a local emulator of the API. It keeps its data in memory, and needs no account.

```bash
npm install --save-dev @acme/server
PORT=8787 npx acme-server
```

```text
acme-server listening on http://127.0.0.1:8787
```

`PORT=0` picks a free port and prints it. Any key that starts with `acme_test_` works. Each key
has its own data, which starts from the same seed: products `prod_001` to `prod_024`, a `paid`
order `order_0001` and a `shipped` order `order_0002`. On a new key the first cart is
`cart_0001` and the first new order is `order_0003`. `acme reset` restores the seed data.

## Usage

```text
acme [--json] <group> <command> [arguments] [options]
```

| Group | Commands |
|---|---|
| `products` | `list`, `get` |
| `carts` | `create`, `get`, `add`, `update`, `remove` |
| `orders` | `create`, `list`, `get`, `cancel` |
| `reset` | (none) |

`--json` is a global option. It can go before the group or after the command. `-h` or `--help`
prints help for any group or command, and `acme help <group>` does the same.

Money in the tables is in dollars, such as `$129.00`. With `--json` it is integer cents, such as
`12900`.

The examples below run in order on one new key against the emulator.

## Products

### `acme products list`

Lists products in id order.

| Option | Meaning |
|---|---|
| `--q <text>` | Match the name and the description |
| `--category <name>` | Only this category: `audio`, `computing`, `home` or `outdoors` |
| `--limit <n>` | Page size, 1 to 50. Default 10 |
| `--cursor <c>` | The `next cursor` value of the previous page |

```bash
acme products list
```

```text
ID        NAME                 CATEGORY   PRICE    STOCK
prod_001  Studio Headphones    audio      $129.00  24
prod_002  Wireless Earbuds     audio      $79.00   40
prod_003  Bluetooth Speaker    audio      $59.00   30
prod_004  USB Microphone       audio      $89.00   15
prod_005  Vinyl Turntable      audio      $249.00  0
prod_006  Soundbar             audio      $179.00  12
prod_007  Mechanical Keyboard  computing  $119.00  20
prod_008  Ergonomic Mouse      computing  $49.00   48
prod_009  USB-C Hub            computing  $39.00   60
prod_010  27-inch Monitor      computing  $329.00  8
next cursor: prod_010
```

The `next cursor` line appears only when there is another page. Pass its value to `--cursor`,
with the same filters:

```bash
acme products list --category home --limit 3
acme products list --category home --limit 3 --cursor prod_015
```

```text
ID        NAME              CATEGORY  PRICE   STOCK
prod_013  Desk Lamp         home      $35.00  35
prod_014  Pour-Over Kettle  home      $55.00  18
prod_015  Coffee Grinder    home      $89.00  14
next cursor: prod_015
ID        NAME           CATEGORY  PRICE    STOCK
prod_016  Air Purifier   home      $149.00  10
prod_017  Smart Plug     home      $15.00   0
prod_018  Throw Blanket  home      $45.00   28
```

An empty page prints `no results`.

### `acme products get <id>`

```bash
acme products get prod_005
```

```text
id: prod_005
name: Vinyl Turntable
description: Belt-drive turntable with a preamp.
category: audio
price: $249.00
stock: 0
```

## Carts

Each cart command prints the cart: its fields, then a table of its lines when it has any.

### `acme carts create`

```bash
acme carts create
```

```text
id: cart_0001
items: 0
subtotal: $0.00
created: 2026-11-27T15:44:59.221Z
updated: 2026-11-27T15:44:59.221Z
```

### `acme carts add <id> <productId>`

Adds a product to a cart. If the product is already in the cart, it adds to the quantity.

| Option | Meaning |
|---|---|
| `--quantity <n>` | How many to add, 1 to 99. Default 1 |

```bash
acme carts add cart_0001 prod_013 --quantity 2
acme carts add cart_0001 prod_020
```

The output of the second command:

```text
id: cart_0001
items: 2
subtotal: $99.00
created: 2026-11-27T15:44:59.221Z
updated: 2026-11-27T15:44:59.340Z

PRODUCT   QTY  UNIT    TOTAL   NAME
prod_013  2    $35.00  $70.00  Desk Lamp
prod_020  1    $29.00  $29.00  Insulated Bottle
```

### `acme carts update <id> <productId>`

Sets the quantity of a product that is in the cart.

| Option | Meaning |
|---|---|
| `--quantity <n>` | Required. The new quantity, 1 to 99 |

```bash
acme carts update cart_0001 prod_020 --quantity 3
```

### `acme carts remove <id> <productId>`

Removes a product from the cart.

```bash
acme carts remove cart_0001 prod_013
```

### `acme carts get <id>`

```bash
acme carts get cart_0001
```

```text
id: cart_0001
items: 1
subtotal: $87.00
created: 2026-11-27T15:44:59.221Z
updated: 2026-11-27T15:44:59.458Z

PRODUCT   QTY  UNIT    TOTAL   NAME
prod_020  3    $29.00  $87.00  Insulated Bottle
```

## Orders

### `acme orders create`

Checks out a cart. On success the order is `paid`, the stock goes down and the cart is emptied.

| Option | Meaning |
|---|---|
| `--cart <id>` | Required. The cart to check out |
| `--payment-token <t>` | Required. On the emulator, `tok_declined` is declined and any other token, such as `tok_ok`, succeeds |
| `--coupon <code>` | A coupon code. Codes are case-sensitive |
| `--idempotency-key <k>` | A key that already created an order returns that order and creates nothing |

```bash
acme orders create --cart cart_0001 --payment-token tok_ok --coupon WELCOME10 --idempotency-key order-7f3a
```

```text
id: order_0003
status: paid
cart: cart_0001
subtotal: $87.00
discount: $8.70
coupon: WELCOME10
total: $78.30
created: 2026-11-27T15:44:59.566Z
updated: 2026-11-27T15:44:59.566Z

PRODUCT   QTY  UNIT    TOTAL   NAME
prod_020  3    $29.00  $87.00  Insulated Bottle
```

Run the same command again and it prints the same order, `order_0003`, with the same `created`
time. No second order is placed. Without `--idempotency-key`, a second run fails with
`cart_empty`, because the first one emptied the cart.

On the emulator, the coupons are `WELCOME10` (10% off), `SAVE5` (500 cents off a subtotal of at
least 5000) and `EXPIRED20` (expired).

### `acme orders list`

Lists orders in id order.

| Option | Meaning |
|---|---|
| `--status <s>` | `paid`, `shipped` or `canceled` |
| `--limit <n>` | Page size, 1 to 50. Default 10 |
| `--cursor <c>` | The `next cursor` value of the previous page |

```bash
acme orders list
```

```text
ID          STATUS   QTY  TOTAL    CREATED
order_0001  paid     3    $227.00  2026-01-01T00:00:00.000Z
order_0002  shipped  1    $35.00   2026-01-01T00:00:00.000Z
order_0003  paid     3    $78.30   2026-11-27T15:44:59.566Z
```

`QTY` is the number of units in the order, summed over its lines.

```bash
acme orders list --status paid --limit 1
```

```text
ID          STATUS  QTY  TOTAL    CREATED
order_0001  paid    3    $227.00  2026-01-01T00:00:00.000Z
next cursor: order_0001
```

### `acme orders get <id>`

```bash
acme orders get order_0002
```

```text
id: order_0002
status: shipped
cart: cart_seed_2
subtotal: $35.00
discount: $0.00
coupon: -
total: $35.00
created: 2026-01-01T00:00:00.000Z
updated: 2026-01-01T00:00:00.000Z

PRODUCT   QTY  UNIT    TOTAL   NAME
prod_013  1    $35.00  $35.00  Desk Lamp
```

### `acme orders cancel <id>`

Cancels a `paid` order and returns its stock. It prints the order with status `canceled`.

```bash
acme orders cancel order_0001
```

```text
id: order_0001
status: canceled
cart: cart_seed_1
subtotal: $227.00
discount: $0.00
coupon: -
total: $227.00
created: 2026-01-01T00:00:00.000Z
updated: 2026-11-27T15:44:59.845Z

PRODUCT   QTY  UNIT     TOTAL    NAME
prod_001  1    $129.00  $129.00  Studio Headphones
prod_008  2    $49.00   $98.00   Ergonomic Mouse
```

A `shipped` or `canceled` order cannot be canceled:

```bash
acme orders cancel order_0002
```

```text
error: order_not_cancelable: Order order_0002 is shipped and cannot be canceled
```

## `acme reset`

Restores the seed data of the API key. It prints `ok`.

```bash
acme reset
```

```text
ok
```

## JSON output

With `--json`, a result is printed on stdout as the API returns it, with money in cents:

```bash
acme --json products get prod_013
```

```json
{
  "id": "prod_013",
  "name": "Desk Lamp",
  "description": "Dimmable LED lamp.",
  "category": "home",
  "priceCents": 3500,
  "stock": 35
}
```

A list prints `{ "data": [...], "nextCursor": ... }`, where `nextCursor` is `null` on the last
page. `reset` prints `{ "ok": true }`.

An error from the API is printed on stderr as the API's error body, and stdout stays empty:

```bash
acme --json orders cancel order_0002
```

```json
{
  "error": {
    "code": "order_not_cancelable",
    "message": "Order order_0002 is shipped and cannot be canceled"
  }
}
```

Other errors, such as a missing key, an unreachable server or a usage error, stay plain text on
stderr, also with `--json`.

`--json` combines well with `jq`:

```bash
cart=$(acme --json carts create | jq -r .id)
acme carts add "$cart" prod_022 --quantity 2 > /dev/null
acme --json orders create --cart "$cart" --payment-token tok_ok | jq '{id, totalCents}'
```

```json
{
  "id": "order_0003",
  "totalCents": 7800
}
```

## Errors and exit codes

| Exit code | Meaning |
|---|---|
| 0 | Success, or help was printed |
| 1 | The API answered with an error, the server could not be reached, or the key is missing |
| 2 | A usage error: an unknown command or option, a missing required option, or a value that is not an integer |

Without `--json`, an error is one line on stderr. An API error reads `error: <code>: <message>`:

```text
error: not_found: Product prod_999 not found
error: invalid_request: status: Invalid option: expected one of "paid"|"shipped"|"canceled"
error: unauthorized: Missing or invalid API key: send "Authorization: Bearer <key>" with a key of at most 256 characters that is acme_test_ and then one or more letters, digits or the characters . _ ~ + / - (optionally ending in = padding), such as acme_test_demo; the CLI and the SDK send ACME_API_KEY this way
```

The API checks option values such as `--status` and `--category`, so a wrong value exits 1 with
`invalid_request`. Other errors carry no code:

```text
error: Acme needs an API key: pass `apiKey` or set ACME_API_KEY
error: GET http://127.0.0.1:65530/v1/products failed: fetch failed: connect ECONNREFUSED 127.0.0.1:65530
```

Usage errors exit 2:

```text
error: required option '--payment-token <t>' not specified
error: option '--quantity <n>' argument 'two' is invalid. not an integer
error: unknown command 'lst'
(Did you mean list?)
```

The API error codes:

| Code | HTTP status | When |
|---|---|---|
| `unauthorized` | 401 | A missing or invalid API key |
| `invalid_request` | 400 | A value fails validation, or names an unknown cursor |
| `invalid_request` | 413 | The request body is larger than 64 KiB |
| `not_found` | 404 | An unknown product, cart, order or cart line |
| `insufficient_stock` | 409 | An order asks for more than the stock |
| `cart_empty` | 409 | An order for a cart with no items |
| `payment_declined` | 402 | The payment was declined |
| `coupon_invalid` | 422 | An unknown or expired coupon, or a subtotal below its minimum |
| `order_not_cancelable` | 409 | Canceling a `shipped` or `canceled` order |
| `internal_error` | 500 | An unexpected fault in the API |
