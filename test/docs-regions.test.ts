import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { regionText, scanRegions } from '../scripts/docs-regions.ts'

const SCRIPT = resolve(dirname(fileURLToPath(import.meta.url)), '../scripts/docs-regions.ts')

const run = (...args: string[]) =>
  spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', SCRIPT, ...args], {
    encoding: 'utf8',
  })

const file = (path: string, ...lines: string[]) => ({ path, text: lines.join('\n') })
const messages = (files: { path: string; text: string }[]) =>
  scanRegions(files).problems.map((p) => `${p.file}:${p.line}: ${p.message}`)

test('reads a region with its marker line and body', () => {
  const { regions, problems } = scanRegions([
    file('a.ts', 'before', '// #region one', 'inside', '// #endregion', 'after'),
  ])
  assert.deepEqual(problems, [])
  assert.deepEqual(regions, [{ name: 'one', file: 'a.ts', line: 2, body: ['inside'] }])
})

test('refuses a region inside another', () => {
  assert.deepEqual(
    messages([
      file('a.ts', '// #region outer', '// #region inner', 'x', '// #endregion', '// #endregion'),
    ]),
    ['a.ts:2: #region inner is inside outer', 'a.ts:5: #endregion has no #region'],
  )
})

test('refuses unbalanced markers', () => {
  assert.deepEqual(messages([file('a.ts', 'x', '// #endregion')]), [
    'a.ts:2: #endregion has no #region',
  ])
  assert.deepEqual(messages([file('a.ts', '// #region open', 'x')]), [
    'a.ts:1: #region open never ends',
  ])
})

test('refuses a name used twice, across files', () => {
  assert.deepEqual(
    messages([
      file('a.ts', '// #region same', 'x', '// #endregion'),
      file('b.ts', '// #region same', 'y', '// #endregion'),
    ]),
    ['b.ts:1: #region same is also at a.ts:1'],
  )
})

test('refuses malformed markers, names that are not kebab-case and empty regions', () => {
  assert.deepEqual(
    messages([
      file('a.ts', '//#region tight', '// #region', '// #endregion name'),
      file('b.ts', '// #region Camel_Case', 'x', '// #endregion'),
      file('c.ts', '// #region blank', '', '// #endregion'),
    ]),
    [
      'a.ts:1: malformed marker: write "// #region <name>" or "// #endregion"',
      'a.ts:2: malformed marker: write "// #region <name>" or "// #endregion"',
      'a.ts:3: malformed marker: write "// #region <name>" or "// #endregion"',
      'b.ts:1: #region Camel_Case is not kebab-case',
      'c.ts:1: #region blank is empty',
    ],
  )
})

test('prints a region dedented, without blank edges or trailing spaces', () => {
  const [region] = scanRegions([
    file(
      'a.ts',
      'function f() {',
      '  // #region body',
      '',
      '  const a = 1  ',
      '  if (a) {',
      '    return a',
      '  }',
      '',
      '  // #endregion',
      '}',
    ),
  ]).regions
  assert.ok(region)
  assert.equal(regionText(region), 'const a = 1\nif (a) {\n  return a\n}\n')
})

test('the repository has valid regions, and --print writes one', () => {
  const list = run()
  assert.equal(list.status, 0, list.stderr)
  assert.match(list.stdout, /^config +reeval\.project\.config\.ts:1$/m)

  const print = run('--print', 'config')
  assert.equal(print.status, 0, print.stderr)
  assert.match(print.stdout, /^import \{ defineConfig, defineSuite \} from 'reeval'\n/)
  assert.doesNotMatch(print.stdout, /#(?:end)?region/)
})

test('--print fails on an unknown region', () => {
  const r = run('--print', 'no-such-region')
  assert.equal(r.status, 1)
  assert.match(r.stderr, /No region "no-such-region"/)
})

test('prints a region without each #docs-hide line and the line after it', () => {
  const [region] = scanRegions([
    file(
      'a.ts',
      '// #region one',
      "import { a } from 'a'",
      '// #docs-hide',
      "import { oracles } from './oracles.ts'",
      'export default {',
      '  a,',
      '  // #docs-hide',
      '  oracles,',
      '}',
      '// #endregion',
    ),
  ]).regions
  assert.ok(region)
  assert.equal(regionText(region), "import { a } from 'a'\nexport default {\n  a,\n}\n")
})

test('refuses a #docs-hide that does not precede one whole line', () => {
  assert.deepEqual(
    messages([
      file('a.ts', '// #region one', 'x', '// #docs-hide', 'f({', '})', '// #endregion'),
      file('b.ts', '// #region two', 'x', '// #docs-hide', '// #endregion'),
      file('c.ts', '// #region three', 'x', '// #docs-hide', '', 'y', '// #endregion'),
    ]),
    [
      'a.ts:3: #docs-hide must precede one whole line: f({',
      'b.ts:3: #docs-hide must precede one whole line: (end of region)',
      'c.ts:3: #docs-hide must precede one whole line: (blank)',
    ],
  )
})
