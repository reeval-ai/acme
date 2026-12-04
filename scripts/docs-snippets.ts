/**
 * Typechecks every TypeScript code block in the reeval docs against the installed `reeval` package.
 *
 * Usage: `node --experimental-strip-types scripts/docs-snippets.ts [docs-dir] [--verbose]`, with
 * the default `../reeval/docs`. Writes each block to `docs-snippets/.generated/`, typechecks that
 * folder with `tsc`, and maps each diagnostic back to its MDX file and line.
 */
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const unknownFlags = args.filter((arg) => arg.startsWith('--') && arg !== '--verbose')
const positional = args.filter((arg) => !arg.startsWith('--'))
if (unknownFlags.length > 0 || positional.length > 1) {
  console.error(`Unknown arguments: ${[...unknownFlags, ...positional.slice(1)].join(' ')}`)
  console.error('Usage: docs-snippets.ts [docs-dir] [--verbose]')
  process.exit(2)
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = resolve(positional[0] ?? join(root, '../reeval/docs'))
const verbose = args.includes('--verbose')
const docsLabel = basename(docsDir)
const outDir = join(root, 'docs-snippets', '.generated')
const tsconfig = join(root, 'docs-snippets', 'tsconfig.json')

const checkedLangs = new Set(['ts', 'typescript'])
const countedLangs = ['ts', 'tsx', 'typescript']
/** The subpaths whose exports a block may name without importing them. */
const pkgSubpaths = ['', '/graders', '/agent', '/sandbox', '/gateway', '/provider/boat']
/** Names the docs use without declaring them, with the type the docs give them. */
const conventionalNames: Record<string, string> = { c: 'TrialContext', turn: 'Turn' }

/**
 * The shape of a block's code after its imports. Only `module` blocks are typechecked.
 * - `property-list`: object members, such as `sandbox: docker(),`.
 * - `object-literal`: a bare `{ ... }`.
 * - `list-items`: expressions that end in a comma, such as an entry of `graders: [...]`.
 * - `diff`: lines that start with `+` or `-`.
 */
type Shape = 'module' | 'property-list' | 'object-literal' | 'list-items' | 'diff'
type Category = 'ok' | 'fails' | 'skipped'

/** One fenced code block, with its content dedented by the fence's indentation. */
interface Block {
  page: string
  index: number
  title: string | undefined
  /** 1-based MDX line of the first content line. */
  startLine: number
  code: string
  shape: Shape
}

interface Generated {
  block: Block
  variant: string
  lineMap: number[]
}

interface Diagnostic {
  file: string
  line: number
  code: string
  message: string
}

interface Located {
  where: string
  code: string
  message: string
  syntax: boolean
}

function listMdx(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listMdx(path))
    else if (entry.name.endsWith('.mdx')) out.push(path)
  }
  return out.sort()
}

function readVariables(): Record<string, string> {
  const configPath = join(docsDir, '..', 'docs.json')
  const vars: Record<string, string> = {}
  if (existsSync(configPath)) {
    const parsed: unknown = JSON.parse(readFileSync(configPath, 'utf8'))
    if (typeof parsed === 'object' && parsed !== null && 'variables' in parsed) {
      const { variables } = parsed
      if (typeof variables === 'object' && variables !== null) {
        for (const [key, value] of Object.entries(variables)) vars[key] = String(value)
      }
    }
  }
  vars.pkg = 'reeval'
  return vars
}

const leadingWhitespace = (line: string): number => line.length - line.trimStart().length

const blank = (m: string): string => m.replace(/[^\n]/g, ' ')

/** Code with comments, strings and regular expressions blanked, for shape and name tests only. */
function stripForShape(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|\s)\/\/.*$/gm, '$1')
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, blank)
    .replace(/(?<=[(,=:[!&|?{};]\s*)\/(?![/*])(?:\\.|\[[^\]\n]*\]|[^/\\\n])+\/[a-z]*/g, blank)
}

function bodyOf(code: string): string {
  const lines = code.split('\n')
  const stripped = stripForShape(code).split('\n')
  let head = 0
  let i = 0
  while (i < lines.length) {
    if ((stripped[i] ?? '').trim() === '') {
      i++
      continue
    }
    if (!/^\s*import\b/.test(stripped[i] ?? '')) break
    while (i < lines.length && !/\bfrom\s*['"]|^\s*import\s*['"]/.test(lines[i] ?? '')) i++
    i++
    head = i
  }
  return lines.slice(head).join('\n')
}

function detectShape(code: string): Shape {
  const lines = code.split('\n').filter((line) => line.trim() !== '')
  if (lines.some((line) => /^[+-]/.test(line)) && lines.every((line) => /^[+\- ]/.test(line))) {
    return 'diff'
  }
  const significant = stripForShape(bodyOf(code))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
  const first = significant[0]
  if (first === undefined) return 'module'
  if (first.startsWith('{')) return 'object-literal'
  if (/^(?:['"]?[A-Za-z_$][\w$-]*['"]?\??\s*:(?!:)|\.\.\.[A-Za-z_$])/.test(first)) {
    return 'property-list'
  }
  if (significant.at(-1)?.endsWith(',')) return 'list-items'
  return 'module'
}

function extractBlocks(file: string, vars: Record<string, string>, placeholders: Set<string>) {
  const page = relative(docsDir, file).split(sep).join('/')
  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  const blocks: Block[] = []
  const langCounts = new Map<string, number>()
  let index = 0
  for (let i = 0; i < lines.length; i++) {
    const open = /^(\s*)(`{3,}|~{3,})\s*([\w+-]*)(.*)$/.exec(lines[i] ?? '')
    if (!open) continue
    const [, indentText = '', fence = '', lang = '', meta = ''] = open
    const closer = new RegExp(`^\\s*${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`)
    let end = i + 1
    while (end < lines.length && !closer.test(lines[end] ?? '')) end++
    const tag = lang.toLowerCase() || '(none)'
    langCounts.set(tag, (langCounts.get(tag) ?? 0) + 1)
    if (checkedLangs.has(tag)) {
      const indent = indentText.length
      const code = lines
        .slice(i + 1, end)
        .map((line) => line.slice(Math.min(indent, leadingWhitespace(line))))
        .join('\n')
        .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) => {
          placeholders.add(name)
          return vars[name] ?? match
        })
      index++
      blocks.push({
        page,
        index,
        title: /title="([^"]+)"/.exec(meta)?.[1],
        startLine: i + 2,
        code,
        shape: detectShape(code),
      })
    }
    i = end
  }
  return { blocks, langCounts }
}

const blockFile = (block: Block, variant: string): string => {
  const name = variant === 'module' ? `${block.index}.ts` : `${block.index}.${variant}.ts`
  return join(outDir, block.page.replace(/\.mdx$/, ''), name)
}

const importPath = (from: string, to: string): string => {
  const rel = relative(dirname(from), to).split(sep).join('/')
  return rel.startsWith('.') ? rel : `./${rel}`
}

const exportsName = (block: Block, name: string): boolean =>
  new RegExp(
    `export\\s+(?:declare\\s+)?(?:const|let|var|function|class|async\\s+function)\\s+${name}\\b|export\\s*\\{[^}]*\\b${name}\\b`,
  ).test(block.code)

const bindsAtTopLevel = (code: string, name: string): boolean =>
  new RegExp(
    [
      `^(?:export\\s+)?(?:const|let|var|class|(?:async\\s+)?function)\\s+${name}\\b`,
      `^(?:export\\s+)?(?:const|let|var)\\s+[{[][^=]*\\b${name}\\b[^=]*=`,
      `^import\\b[^;'"]*?[{,\\s]${name}[\\s,}][^;'"]*?\\bfrom\\b`,
    ].join('|'),
    'm',
  ).test(code)

/** The block a relative import names, by title: the nearest earlier block on the page first. */
function findTarget(block: Block, spec: string, names: string[], all: Block[]): Block | undefined {
  const exact = posix.normalize(posix.join(posix.dirname(block.title ?? 'evals/x.ts'), spec))
  const tail = spec.replace(/^(?:\.\.?\/)+/, '')
  const matches = (b: Block) =>
    b !== block &&
    b.shape === 'module' &&
    b.title !== undefined &&
    (b.title === exact || b.title === tail || b.title.endsWith(`/${tail}`)) &&
    names.every((name) => exportsName(b, name))
  const samePage = all.filter((b) => b.page === block.page && matches(b))
  const before = samePage.filter((b) => b.index < block.index)
  return before.at(-1) ?? samePage[0] ?? all.find(matches)
}

/** The names a relative import binds, from the `{ ... }` clause before its specifier. */
function importedNames(code: string, offset: number): string[] {
  const clause = code.slice(code.lastIndexOf('import', offset), offset)
  return (/\{([^}]*)\}/.exec(clause)?.[1] ?? '')
    .split(',')
    .map((part) => part.trim().replace(/^type\s+/, ''))
    .map((part) => part.split(/\s+as\s+/)[0]?.trim())
    .filter((name): name is string => !!name)
}

interface ImportRewrite {
  code: string
  stubs: { spec: string; names: string[] }[]
  resolved: string[]
}

/** Whether an acme file exists and exports every name, so a docs import of it means that file. */
function acmeExportsAll(path: string, names: string[]): boolean {
  if (!existsSync(path)) return false
  const text = readFileSync(path, 'utf8')
  const listed = [...text.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) =>
    (m[1] ?? '').split(',').map((part) =>
      part
        .trim()
        .split(/\s+as\s+/)
        .at(-1)
        ?.trim(),
    ),
  )
  const declared = (name: string) =>
    new RegExp(`export\\s+(?:const|let|function|class|type|interface)\\s+${name}\\b`).test(text)
  return names.every((name) => listed.includes(name) || declared(name))
}

/**
 * Points each relative import at the generated file of the block it names, else at the acme file
 * it names when that file exports every name (the docs blocks come from acme's evals), else at a
 * stub.
 */
function rewriteImports(block: Block, all: Block[]): ImportRewrite {
  const stubs: { spec: string; names: string[] }[] = []
  const resolved: string[] = []
  const self = blockFile(block, 'module')
  const code = block.code.replace(
    /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"\n]+)\2/g,
    (_match, lead: string, quote: string, spec: string, offset: number) => {
      const names = importedNames(block.code, offset)
      const target = findTarget(block, spec, names, all)
      if (target) {
        resolved.push(`${spec} -> ${docsLabel}/${target.page}:${target.startLine}`)
        return `${lead}${quote}${importPath(self, blockFile(target, 'module'))}${quote}`
      }
      const acmePath = posix.normalize(posix.join(posix.dirname(block.title ?? 'evals/x.ts'), spec))
      if (acmeExportsAll(join(root, acmePath), names)) {
        resolved.push(`${spec} -> acme ${acmePath}`)
        return `${lead}${quote}${importPath(self, join(root, acmePath))}${quote}`
      }
      stubs.push({ spec, names })
      return `${lead}${quote}./${basename(blockFile(block, `stub${stubs.length}`))}${quote}`
    },
  )
  return { code, stubs, resolved }
}

/**
 * A module the docs import without showing it, and that acme lacks, most often exports
 * environments, so a stub types each name as `Environment`. A wrong guess surfaces as an error
 * rather than hiding one, as `any` would.
 */
const stubSource = (names: string[]): string =>
  [
    "import type { Environment } from 'reeval'",
    ...names.map((name) => `export declare const ${name}: Environment`),
  ].join('\n')

async function pkgExports(): Promise<Map<string, string>> {
  const owner = new Map<string, string>()
  for (const sub of pkgSubpaths) {
    const mod: object = await import(`reeval${sub}`)
    for (const name of Object.keys(mod)) if (!owner.has(name)) owner.set(name, `reeval${sub}`)
  }
  return owner
}

interface Prelude {
  lines: string[]
  /** Names an earlier block on the page binds but does not export, so no import can supply them. */
  fromPage: Set<string>
}

/**
 * The lines that give a block the names it uses but does not bind: reeval exports, names an
 * earlier block on the same page exports, and conventional names such as `c`.
 */
function prelude(block: Block, all: Block[], exported: Map<string, string>): Prelude {
  const code = block.code
  const used = new Set(stripForShape(code).match(/(?<![.\w$])[A-Za-z_$][\w$]*/g) ?? [])
  const unbound = (name: string) => used.has(name) && !bindsAtTopLevel(code, name)
  const self = blockFile(block, 'module')
  const imports = new Map<string, string[]>()
  const add = (source: string, name: string) =>
    imports.set(source, [...(imports.get(source) ?? []), name])
  const fromPage = new Set<string>()
  const earlier = all.filter((b) => b.page === block.page && b.index < block.index).reverse()
  for (const name of used) {
    if (!unbound(name) || name in conventionalNames) continue
    const source = exported.get(name)
    const binder = earlier.find((b) => bindsAtTopLevel(b.code, name))
    if (source) {
      add(source, name)
    } else if (binder?.shape === 'module' && exportsName(binder, name)) {
      add(importPath(self, blockFile(binder, 'module')), name)
    } else if (binder) {
      fromPage.add(name)
    }
  }
  const declared = Object.entries(conventionalNames).filter(([name]) => unbound(name))
  const types = [...new Set(declared.map(([, type]) => type))].filter(
    (type) => !bindsAtTopLevel(code, type),
  )
  const lines = [
    ...[...imports].map(([source, names]) => `import { ${names.join(', ')} } from '${source}'`),
    ...(types.length > 0 ? [`import type { ${types.join(', ')} } from 'reeval'`] : []),
    ...declared.map(([name, type]) => `declare const ${name}: ${type}`),
  ]
  return { lines, fromPage }
}

function runTsc(extra: string[]): Diagnostic[] {
  const tsc = join(root, 'node_modules', '.bin', 'tsc')
  const result = spawnSync(tsc, ['-p', tsconfig, '--noEmit', '--pretty', 'false', ...extra], {
    cwd: root,
    encoding: 'utf8',
  })
  if (result.error) throw result.error
  if (result.signal) throw new Error(`tsc was killed by ${result.signal}`)
  const output = `${result.stdout}${result.stderr}`
  const diagnostics: Diagnostic[] = []
  for (const line of output.split(/\r?\n/)) {
    const m = /^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/.exec(line)
    if (m) {
      const [, file = '', ln = '0', code = '', message = ''] = m
      diagnostics.push({ file: resolve(root, file), line: Number(ln), code, message })
    } else if (line.startsWith('  ') && diagnostics.length > 0) {
      const last = diagnostics.at(-1)
      if (last) last.message += `\n${line.trim()}`
    } else if (/error TS\d+/.test(line)) {
      throw new Error(`tsc reported an error that is not in a file: ${line}`)
    }
  }
  if (result.status !== 0 && diagnostics.length === 0) {
    throw new Error(`tsc exited with ${result.status} and no diagnostics:\n${output}`)
  }
  const outside = diagnostics.filter((d) => !d.file.startsWith(`${outDir}${sep}`))
  if (outside.length > 0) {
    throw new Error(
      `tsc reported errors outside ${outDir}:\n${outside.map((d) => `${d.file}(${d.line}): ${d.code} ${d.message}`).join('\n')}`,
    )
  }
  return diagnostics
}

/**
 * tsc skips semantic checks for the whole program while any file has a syntax error. A `--noCheck`
 * run reports only parse errors, so the files that do not parse move aside before the full run.
 */
function typecheck(): { diagnostics: Diagnostic[]; syntax: Diagnostic[]; unparsed: Set<string> } {
  const syntax = runTsc(['--noCheck'])
  const unparsed = new Set(syntax.map((d) => d.file))
  for (const file of unparsed) renameSync(file, `${file}.unparsed`)
  return { diagnostics: runTsc([]), syntax, unparsed }
}

const deepest = (message: string): string => shorten(message.split('\n').at(-1) ?? '', 160)

const shorten = (text: string, max = 80): string =>
  text.length > max ? `${text.slice(0, max)}…` : text

/** A stable label for a diagnostic, so the same drift on many pages groups together. */
function errorKind(e: Located): string {
  const lines = e.message.split('\n')
  if (e.syntax) return `syntax: ${lines[0]}`
  const rules: [RegExp, (m: RegExpExecArray) => string][] = [
    [
      /Module '(.+?)' has no exported member(?: named)? '([^']+)'/,
      (m) => `missing export '${m[2]}' from ${m[1]}`,
    ],
    [
      /Property '([^']+)' does not exist on type '(.+?)'\./,
      (m) => `missing property '${m[1]}' on '${shorten(m[2] ?? '')}'`,
    ],
    [
      /known properties, (?:and|but) '([^']+)' does not exist in type/,
      (m) => `unknown key '${m[1]}'`,
    ],
    [
      /Property '([^']+)' is missing in type .* but required/,
      (m) => `missing required key '${m[1]}'`,
    ],
    [/Cannot find name '([^']+)'/, (m) => `undeclared name '${m[1]}'`],
    [/Cannot find module '([^']+)'/, (m) => `missing module '${m[1]}'`],
    [/implicitly has an 'any' type/, () => 'implicit any (follows from another error)'],
  ]
  for (const line of lines.toReversed()) {
    for (const [pattern, label] of rules) {
      const m = pattern.exec(line)
      if (m) return label(m)
    }
  }
  const assign = lines
    .map((line) => /Type '(.+?)' is not assignable to type '(.+?)'\./.exec(line))
    .find((m) => m !== null)
  if (assign) {
    return `type '${shorten(assign[1] ?? '', 40)}' not assignable to '${shorten(assign[2] ?? '', 40)}'`
  }
  return `${e.code}: ${shorten(lines[0] ?? '', 120)}`
}

interface Result {
  block: Block
  category: Category
  errors: Located[]
}

const callbackOverload = (e: Located): boolean =>
  e.code === 'TS2769' && e.message.includes('(helpers: ConfigHelpers)')

/**
 * For `defineConfig({ ... })`, tsc reports only the callback overload's error, which names the
 * object's first key whatever the bad key is. The `config-object` variant has the object overload
 * alone, so its errors name the key that fails.
 */
function preciseConfigErrors(moduleErrors: Located[], configErrors: Located[]): Located[] {
  if (!moduleErrors.some(callbackOverload)) return moduleErrors
  const precise = configErrors.filter(
    (p) => !moduleErrors.some((e) => e.where === p.where && e.message === p.message),
  )
  if (precise.length === 0) return moduleErrors
  return [...moduleErrors.filter((e) => !callbackOverload(e)), ...precise]
}

async function main() {
  const vars = readVariables()
  const placeholders = new Set<string>()
  const blocks: Block[] = []
  const langCounts = new Map<string, number>()
  const pages = listMdx(docsDir)
  for (const file of pages) {
    const found = extractBlocks(file, vars, placeholders)
    blocks.push(...found.blocks)
    for (const [lang, n] of found.langCounts) langCounts.set(lang, (langCounts.get(lang) ?? 0) + n)
  }

  rmSync(outDir, { recursive: true, force: true })
  const generated = new Map<string, Generated>()
  const fromPage = new Map<Block, Set<string>>()
  const stubbed: string[] = []
  const imports: string[] = []
  const exported = await pkgExports()

  for (const block of blocks.filter((b) => b.shape === 'module')) {
    const at = `${docsLabel}/${block.page}:${block.startLine}`
    /** Writes a variant from segments: text with its first MDX line, or synthetic text. */
    const emit = (variant: string, segments: [string[], number | undefined][]) => {
      const lines: string[] = []
      const lineMap: number[] = []
      for (const [text, mdxLine] of segments) {
        text.forEach((line, i) => {
          lines.push(line)
          lineMap.push(mdxLine === undefined ? block.startLine : mdxLine + i)
        })
      }
      const path = blockFile(block, variant)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, `${lines.join('\n')}\n`)
      generated.set(path, { block, variant, lineMap })
    }
    const { code, stubs, resolved } = rewriteImports(block, blocks)
    const added = prelude(block, blocks, exported)
    fromPage.set(block, added.fromPage)
    for (const r of resolved) imports.push(`${at} ${r}`)
    emit('module', [
      [[`// ${at}`, ...added.lines], undefined],
      [code.split('\n'), block.startLine],
    ])
    stubs.forEach(({ spec, names }, i) => {
      stubbed.push(`${at} ${spec} { ${names.join(', ')} }`)
      emit(`stub${i + 1}`, [[stubSource(names).split('\n'), undefined]])
    })
    if (/\bdefineConfig\(\s*\{/.test(code)) {
      emit('config-object', [
        [
          [
            `// ${at}`,
            ...added.lines,
            "import type { ReevalConfig as ConfigObject } from 'reeval'",
            'declare function defineConfigObject(config: ConfigObject): ConfigObject',
          ],
          undefined,
        ],
        [
          code.replace(/\bdefineConfig\((?=\s*\{)/g, 'defineConfigObject(').split('\n'),
          block.startLine,
        ],
      ])
    }
  }

  const { diagnostics, syntax, unparsed } = typecheck()
  const importsUnparsed = (d: Diagnostic): boolean => {
    const spec =
      d.code === 'TS2307' ? /Cannot find module '([^']+)'/.exec(d.message)?.[1] : undefined
    return spec !== undefined && unparsed.has(resolve(dirname(d.file), spec))
  }
  const located = new Map<Block, Map<string, Located[]>>()
  for (const d of [...syntax, ...diagnostics]) {
    if (importsUnparsed(d)) continue
    const gen = generated.get(d.file)
    if (!gen) throw new Error(`diagnostic in an unknown file: ${d.file}`)
    const { block, variant, lineMap } = gen
    const mdxLine = lineMap[Math.min(d.line, lineMap.length) - 1] ?? block.startLine
    const key = variant.startsWith('stub') ? 'module' : variant
    const byVariant = located.get(block) ?? new Map<string, Located[]>()
    const where = `${docsLabel}/${block.page}:${mdxLine}`
    byVariant.set(key, [
      ...(byVariant.get(key) ?? []),
      { where, code: d.code, message: d.message, syntax: syntax.includes(d) },
    ])
    located.set(block, byVariant)
  }

  const results = blocks.map((block): Result => {
    if (block.shape !== 'module') return { block, category: 'skipped', errors: [] }
    const byVariant = located.get(block) ?? new Map<string, Located[]>()
    const names = fromPage.get(block) ?? new Set()
    const boundEarlier = (e: Located) =>
      e.code === 'TS2304' && names.has(/Cannot find name '([^']+)'/.exec(e.message)?.[1] ?? '')
    const errors = preciseConfigErrors(
      byVariant.get('module') ?? [],
      byVariant.get('config-object') ?? [],
    ).filter((e) => !boundEarlier(e))
    return { block, category: errors.length > 0 ? 'fails' : 'ok', errors }
  })
  report(results, { pages: pages.length, langCounts, placeholders, stubbed, imports })
  process.exitCode = results.some((r) => r.category === 'fails') ? 1 : 0
}

interface ReportInputs {
  pages: number
  langCounts: Map<string, number>
  placeholders: Set<string>
  stubbed: string[]
  imports: string[]
}

function report(results: Result[], inputs: ReportInputs) {
  const inCategory = (c: Category) => results.filter((r) => r.category === c)
  const blockAt = (b: Block) => `${docsLabel}/${b.page}:${b.startLine}`
  const fails = inCategory('fails')
  const out: string[] = []
  const other = [...inputs.langCounts].filter(([l]) => !countedLangs.includes(l))
  out.push(`Docs: ${docsDir} (${inputs.pages} pages)`)
  out.push(
    `Fences: ${countedLangs.map((l) => `${l}=${inputs.langCounts.get(l) ?? 0}`).join(' ')}; not TypeScript: ${other
      .map(([l, n]) => `${l}=${n}`)
      .join(' ')}`,
  )
  out.push(`Placeholders replaced: ${[...inputs.placeholders].map((p) => `{{ ${p} }}`).join(', ')}`)
  out.push(
    `Blocks: ${results.length}  ok: ${inCategory('ok').length}  fails: ${fails.length}  skipped: ${inCategory('skipped').length}`,
  )

  if (inputs.stubbed.length > 0) {
    out.push('', 'Imports of unshown files, stubbed as Environment:')
    for (const s of inputs.stubbed) out.push(`  ${s}`)
  }

  const groups = new Map<string, Set<string>>()
  for (const r of fails) {
    for (const e of r.errors) {
      const kind = errorKind(e)
      groups.set(kind, (groups.get(kind) ?? new Set()).add(e.where))
    }
  }
  out.push('', 'Failures by error kind:')
  for (const [kind, wheres] of [...groups].sort((a, b) => b[1].size - a[1].size)) {
    out.push(`  ${wheres.size}  ${kind}`)
    for (const w of wheres) out.push(`       ${w}`)
  }

  out.push('', 'Failing blocks:')
  for (const r of fails) {
    out.push(`  ${blockAt(r.block)} (block ${r.block.index})`)
    for (const e of r.errors) out.push(`    ${e.where} ${e.code} ${deepest(e.message)}`)
  }

  out.push('', 'Skipped: fragment:')
  for (const r of inCategory('skipped')) {
    out.push(`  ${blockAt(r.block)} (block ${r.block.index}) ${r.block.shape}`)
  }

  if (verbose) {
    out.push('', 'Relative imports resolved to other blocks:')
    for (const i of inputs.imports) out.push(`  ${i}`)
  }
  console.log(out.join('\n'))
}

await main()
