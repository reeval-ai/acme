import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'tsdown'
import configs from '../tsdown.config.ts'

type Sdk = typeof import('../src/index.ts')

const packageDir = fileURLToPath(new URL('..', import.meta.url))
let outRoot = ''

before(async () => {
  outRoot = await mkdtemp(join(tmpdir(), 'acme-sdk-build-'))
  for (const config of [configs].flat()) {
    await build({
      ...config,
      config: false,
      cwd: packageDir,
      outDir: join(outRoot, config.outDir ?? 'dist'),
      logLevel: 'error',
    })
  }
})

after(async () => {
  if (outRoot) await rm(outRoot, { recursive: true, force: true })
})

async function load(variant: 'dist' | 'dist/fixed'): Promise<Sdk> {
  return import(pathToFileURL(join(outRoot, variant, 'index.js')).href)
}

function stub(sdk: Sdk) {
  const seen: Headers[] = []
  const fetchStub: typeof fetch = async (_input, init) => {
    seen.push(new Headers(init?.headers))
    return new Response(JSON.stringify({ id: 'order_0001' }), {
      status: 201,
      headers: { 'content-type': 'application/json' },
    })
  }
  const acme = new sdk.Acme({ apiKey: 'acme_test_k', baseUrl: 'http://x.test', fetch: fetchStub })
  return { acme, seen }
}

const input = { cartId: 'cart_0001', paymentToken: 'tok_ok' }

/** `orders.create` as a caller who follows another SDK's convention calls it. */
function createWithOptions(acme: InstanceType<Sdk['Acme']>, options: unknown) {
  const create: (order: typeof input, options: unknown) => Promise<unknown> = acme.orders.create
  return create(input, options)
}

test('every built file imports nothing but Node builtins', async () => {
  for (const file of [
    'dist/index.js',
    'dist/index.d.ts',
    'dist/fixed/index.js',
    'dist/fixed/index.d.ts',
  ]) {
    const text = await readFile(join(outRoot, file), 'utf8')
    const specifiers = [
      ...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g),
    ].map((match) => match[1])
    assert.deepEqual(
      specifiers.filter((specifier) => !specifier?.startsWith('node:')),
      [],
      file,
    )
  }
})

test('the default build drops a second argument to orders.create, as the source does', async () => {
  const { acme, seen } = stub(await load('dist'))
  assert.deepEqual(await createWithOptions(acme, { idempotencyKey: 'k' }), { id: 'order_0001' })
  assert.equal(seen[0]?.has('idempotency-key'), false)
})

test('the fixed build refuses a second argument to orders.create before any request', async () => {
  const sdk = await load('dist/fixed')
  const { acme, seen } = stub(sdk)
  await assert.rejects(createWithOptions(acme, { idempotencyKey: 'k' }), (error) => {
    assert.ok(sdk.isAcmeError(error))
    assert.equal(error.code, 'invalid_request')
    assert.equal(error.status, 400)
    assert.match(error.message, /put idempotencyKey inside the first/)
    return true
  })
  assert.equal(seen.length, 0)
})

test('the fixed build sends orders.create with the key inside the input', async () => {
  const { acme, seen } = stub(await load('dist/fixed'))
  await acme.orders.create({ ...input, idempotencyKey: 'k' })
  await createWithOptions(acme, undefined)
  assert.equal(seen[0]?.get('idempotency-key'), 'k')
  assert.equal(seen[1]?.has('idempotency-key'), false)
})
