/**
 * Assembles `evals/vendor/`: the package folders and scripts the evals copy into their sandboxes.
 * Run after `pnpm build`.
 */
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ACME_BASE_URL } from '../evals/acme-api.ts'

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
}

/** Artifact path to its built source, relative to the repository root. */
const copies: Record<string, string> = {
  'acme-sdk/dist/index.js': 'packages/sdk/dist/index.js',
  'acme-sdk/dist/index.d.ts': 'packages/sdk/dist/index.d.ts',
  'acme-sdk-fixed/dist/index.js': 'packages/sdk/dist/fixed/index.js',
  'acme-sdk-fixed/dist/index.d.ts': 'packages/sdk/dist/fixed/index.d.ts',
}

const cliBin = 'packages/cli/dist/bin.mjs'

const mcpBin = 'packages/mcp/dist/bin.mjs'

const missing = [...Object.values(copies), cliBin, mcpBin].filter(
  (source) => !existsSync(join(root, source)),
)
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

// The CLI fixture installs this package from its own vendor/ folder, so a plain directory() copies
// both. bin.mjs sits outside dist/, which directory() leaves out by default.
const cliOut = join(root, 'evals', 'fixtures', 'cli', 'vendor', 'acme-cli')
rmSync(cliOut, { recursive: true, force: true })
mkdirSync(cliOut, { recursive: true })
writeFileSync(
  join(cliOut, 'package.json'),
  `${JSON.stringify({ name: '@acme/cli', version: '1.0.0', type: 'module', bin: { acme: './bin.mjs' } }, null, 2)}\n`,
)
copyFileSync(join(root, cliBin), join(cliOut, 'bin.mjs'))
chmodSync(join(cliOut, 'bin.mjs'), 0o755)
written.push(
  '../fixtures/cli/vendor/acme-cli/package.json',
  '../fixtures/cli/vendor/acme-cli/bin.mjs',
)

// The bundle imports only node: builtins, so the prelude runs before acme-mcp reads its env.
const prelude = [
  '#!/usr/bin/env node',
  '// acme-mcp on stdio, on the hosted API with a new acme_test_ key: each MCP session starts from the seed data.',
  `process.env.ACME_BASE_URL ??= ${JSON.stringify(ACME_BASE_URL)}`,
  "process.env.ACME_API_KEY = 'acme_test_' + crypto.randomUUID()",
]
const bundle = readFileSync(join(root, mcpBin), 'utf8').replace(/^#!.*\n/, '')
const mcpScript = join(out, 'acme-mcp.mjs')
writeFileSync(mcpScript, `${prelude.join('\n')}\n${bundle}`)
chmodSync(mcpScript, 0o755)
written.push('acme-mcp.mjs')

console.log(`Wrote evals/vendor/ (${written.length} files):`)
for (const path of written.sort()) console.log(`  ${path}`)
