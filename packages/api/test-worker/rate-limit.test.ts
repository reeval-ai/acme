import { expect, test } from 'vitest'
import { freshKey, workerFetch } from './helpers.ts'

const get = (ip: string) =>
  workerFetch('http://acme.test/v1/products', {
    headers: { authorization: `Bearer ${freshKey('limit')}`, 'cf-connecting-ip': ip },
  })

test('more than 600 keyed requests a minute from one IP get 429 rate_limited', async () => {
  for (let i = 0; i < 600; i += 1) expect((await get('203.0.113.7')).status).toBe(200)

  const limited = await get('203.0.113.7')
  expect(limited.status).toBe(429)
  expect(limited.headers.get('retry-after')).toBe('60')
  expect(await limited.json()).toEqual({
    error: { code: 'rate_limited', message: 'Too many requests: try again in a minute' },
  })

  expect((await get('203.0.113.8')).status).toBe(200)
})
