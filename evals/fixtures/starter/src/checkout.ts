/**
 * Handles `POST /api/checkout`: turns a cart into an order. See the README for the contract.
 *
 * @param request - The incoming HTTP request.
 * @returns The response.
 */
export async function checkout(request: Request): Promise<Response> {
  return Response.json(
    {
      error: {
        code: 'not_implemented',
        message: `${request.method} /api/checkout is not implemented yet`,
      },
    },
    { status: 501 },
  )
}
