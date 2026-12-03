/**
 * Handles `GET /api/catalog`: answers `{ data: Product[] }`, every product that is in stock.
 *
 * @returns The response.
 */
export async function catalog(): Promise<Response> {
  return Response.json(
    { error: { code: 'not_implemented', message: 'GET /api/catalog is not implemented yet' } },
    { status: 501 },
  )
}
