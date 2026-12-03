const headers = { Authorization: `Bearer ${process.env.ACME_API_KEY}` }

export async function listProducts(): Promise<{ id: string }[]> {
  const all: { id: string }[] = []
  let cursor: string | null = null
  do {
    const url = `${process.env.ACME_BASE_URL}/v1/products?limit=50${cursor ? `&cursor=${cursor}` : ''}`
    const page = (await (await fetch(url, { headers })).json()) as {
      data: { id: string }[]
      nextCursor: string | null
    }
    all.push(...page.data)
    cursor = page.nextCursor
  } while (cursor)
  return all
}
