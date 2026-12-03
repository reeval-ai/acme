/**
 * Assembles `evals/vendor/`: the package folders and bins the evals copy into their sandboxes.
 * Run after `pnpm build`.
 */
import { chmodSync, copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'evals', 'vendor')

const sdkExports = { '.': { types: './dist/index.d.ts', default: './dist/index.js' } }

const manifests: Record<string, object> = {
  'acme-sdk/package.json': {
    name: '@acme/sdk',
    version: '2.0.0',
    type: 'module',
    types: './dist/index.d.ts',
    exports: sdkExports,
  },
  'acme-sdk-fixed/package.json': {
    name: '@acme/sdk',
    version: '2.1.0',
    type: 'module',
    types: './dist/index.d.ts',
    exports: sdkExports,
  },
  'acme-server/package.json': {
    name: '@acme/server',
    version: '1.0.0',
    type: 'module',
    bin: { 'acme-server': './dist/node.mjs' },
  },
  'acme-cli/package.json': {
    name: '@acme/cli',
    version: '1.0.0',
    type: 'module',
    bin: { acme: './dist/bin.mjs' },
  },
  'acme-mcp/package.json': {
    name: '@acme/mcp',
    version: '1.0.0',
    type: 'module',
    bin: { 'acme-mcp': './dist/bin.mjs' },
  },
}

/** Artifact path to its built source, relative to the repository root. */
const copies: Record<string, string> = {
  'acme-sdk/dist/index.js': 'packages/sdk/dist/index.js',
  'acme-sdk/dist/index.d.ts': 'packages/sdk/dist/index.d.ts',
  'acme-sdk-fixed/dist/index.js': 'packages/sdk/dist/fixed/index.js',
  'acme-sdk-fixed/dist/index.d.ts': 'packages/sdk/dist/fixed/index.d.ts',
  'acme-server/dist/node.mjs': 'packages/api/dist/node.mjs',
  'acme-cli/dist/bin.mjs': 'packages/cli/dist/bin.mjs',
  'acme-mcp/dist/bin.mjs': 'packages/mcp/dist/bin.mjs',
}

const missing = Object.values(copies).filter((source) => !existsSync(join(root, source)))
if (missing.length > 0) {
  console.error(`Missing build output:\n${missing.map((m) => `  ${m}`).join('\n')}`)
  console.error('Run `pnpm build` first.')
  process.exit(1)
}

rmSync(out, { recursive: true, force: true })

const written: string[] = []

for (const [path, manifest] of Object.entries(manifests)) {
  const target = join(out, path)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, `${JSON.stringify(manifest, null, 2)}\n`)
  written.push(path)
}

for (const [path, source] of Object.entries(copies)) {
  const target = join(out, path)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(root, source), target)
  if (path.endsWith('.mjs')) chmodSync(target, 0o755)
  written.push(path)
}

console.log(`Wrote evals/vendor/ (${written.length} files):`)
for (const path of written.sort()) console.log(`  ${path}`)
