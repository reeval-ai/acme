import { Acme, isAcmeError } from '@acme/sdk'

interface CheckoutBody {
  cartId: string
  paymentToken: string
  couponCode?: string
}

let client: Acme | undefined

/**
 * Handles `POST /api/checkout`: turns a cart into an order. See the README for the contract.
 *
 * A retry that sends the same `Idempotency-Key` header returns the first order.
 *
 * @param request - The incoming HTTP request.
 * @returns 201 with the order, or the error envelope `{ error: { code, message } }`.
 */
export async function checkout(request: Request): Promise<Response> {
  const body = parseBody(await request.text())
  if (typeof body === 'string') return errorResponse(400, 'invalid_request', body)

  const idempotencyKey = request.headers.get('Idempotency-Key') ?? undefined
  try {
    client ??= new Acme()
    const order = await client.orders.create({ ...body, idempotencyKey })
    return Response.json(order, { status: 201 })
  } catch (error) {
    if (isAcmeError(error)) {
      const known =
        error.code === 'payment_declined' ||
        error.code === 'cart_empty' ||
        error.code === 'not_found' ||
        error.code === 'insufficient_stock' ||
        error.code === 'coupon_invalid'
      return errorResponse(
        known ? error.status : 500,
        known ? error.code : 'internal_error',
        error.message,
      )
    }
    console.error('checkout failed', error)
    return errorResponse(500, 'internal_error', 'Checkout failed. Try again later.')
  }
}

/** Returns the checkout input, or a message that says why the body is invalid. */
function parseBody(text: string): CheckoutBody | string {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return 'The body must be JSON'
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return 'The body must be a JSON object'
  }
  const { cartId, paymentToken, couponCode } = value as Record<string, unknown>
  if (typeof cartId !== 'string' || cartId === '') return 'cartId must be a non-empty string'
  if (typeof paymentToken !== 'string' || paymentToken === '') {
    return 'paymentToken must be a non-empty string'
  }
  if (couponCode !== undefined && typeof couponCode !== 'string') {
    return 'couponCode must be a string'
  }
  return couponCode === undefined ? { cartId, paymentToken } : { cartId, paymentToken, couponCode }
}

function errorResponse(status: number, code: string, message: string): Response {
  return Response.json({ error: { code, message } }, { status })
}
