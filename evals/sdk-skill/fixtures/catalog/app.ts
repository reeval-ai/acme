import { catalog } from './catalog.ts'
import { checkout } from './checkout.ts'

/**
 * The web-standard entry point of the shop's backend: it routes each request to its handler.
 *
 * @param request - The incoming HTTP request.
 * @returns The response. Unknown routes answer 404 with the error envelope.
 */
export async function handle(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (request.method === 'POST' && pathname === '/api/checkout') return checkout(request)
  if (request.method === 'GET' && pathname === '/api/catalog') return catalog()
  return Response.json(
    { error: { code: 'not_found', message: `No route for ${request.method} ${pathname}` } },
    { status: 404 },
  )
}
