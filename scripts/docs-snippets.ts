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
import { basename, dirname, join, posix, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docsArg = process.argv.slice(2).find((arg) => !arg.startsWith('--'))
const docsDir = resolve(docsArg ?? join(root, '../reeval/docs'))
const verbose = process.argv.includes('--verbose')
const docsLabel = basename(docsDir)
const outDir = join(root, 'docs-snippets', '.generated')
const tsconfig = join(root, 'docs-snippets', 'tsconfig.json')

const checkedLangs = new Set(['ts', 'tsx', 'typescript'])
const countedLangs = ['ts', 'tsx', 'typescript', 'js', 'mjs']
/** The subpaths whose exports a fragment may name without importing them. */
const pkgSubpaths = ['', '/graders', '/agent', '/sandbox', '/gateway', '/provider/boat']
/** Names the docs use without declaring them, with the type the docs give them. */
const conventionalNames: Record<string, string> = { c: 'TrialContext', turn: 'Turn' }
/** Diagnostics for a name the fragment's page defines elsewhere, and the implicit anys that follow. */
const unresolvedName = new Set(['TS2304', 'TS2552', 'TS7005', 'TS7006', 'TS7031'])

/**
 * The shape of a block's code after its imports:
 * - `module`: statements.
 * - `property-list`: object members, such as `sandbox: docker(),`.
 * - `object-literal`: a bare `{ ... }`.
 * - `list-items`: expressions that end in a comma, such as an entry of `graders: [...]`.
 * - `diff`: lines that start with `+` or `-`.
 */
type Shape = 'module' | 'property-list' | 'object-literal' | 'list-items' | 'diff'
type Category = 'ok' | 'fails' | 'fragment'

/** One fenced code block, with its content dedented by the fence's indentation. */
interface Block {
  page: string
  index: number
  lang: string
  title: string | undefined
  /** 1-based MDX line of the first content line. */
  startLine: number
  code: string
  /** The number of leading lines that hold the block's import declarations. */
  headLines: number
  shape: Shape
  elided: boolean
  closers: string
}

/** A generated file, with the MDX line of each of its lines. */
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

/** A diagnostic placed in the MDX source. */
interface Located {
  where: string
  code: string
  message: string
}

/** A type that object-member fragments are checked against. */
interface Context {
  name: string
  type: string
}

const contexts: Context[] = [
  { name: 'ReevalConfig', type: 'Partial<ReevalConfig>' },
  { name: 'EvalSpec', type: 'Partial<EvalSpec>' },
  { name: 'EnvironmentSpec', type: 'Partial<EnvironmentSpec>' },
  { name: 'SuiteSpec', type: 'Partial<SuiteSpec>' },
]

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

/** Code with comments, strings and regular expressions blanked, for shape tests only. */
function stripForShape(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|\s)\/\/.*$/gm, '$1')
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, blank)
    .replace(/(?<=[(,=:[!&|?{};]\s*)\/(?![/*])(?:\\.|\[[^\]\n]*\]|[^/\\\n])+\/[a-z]*/g, blank)
}

/** Matches a `...` or `…` that stands for omitted code rather than a spread. */
const elision = /…|\.\.\.(?=\s*(?:$|[,;)\]}]))/gm

const blankElisions = (code: string): string => code.replace(elision, (m) => ' '.repeat(m.length))

/** The number of leading lines that are import declarations, or blank lines between them. */
function countHeadLines(code: string): number {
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
  return head
}

function detectShape(code: string, body: string): Shape {
  const lines = code.split('\n').filter((line) => line.trim() !== '')
  if (lines.some((line) => /^[+-]/.test(line)) && lines.every((line) => /^[+\- ]/.test(line))) {
    return 'diff'
  }
  const significant = stripForShape(body)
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

/** The brackets that close what the code leaves open, for a block cut off mid-call. */
function closersFor(code: string): string {
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' }
  const stack: string[] = []
  for (const ch of stripForShape(blankElisions(code))) {
    const closer = pairs[ch]
    if (closer) stack.push(closer)
    else if (ch === stack.at(-1)) stack.pop()
  }
  return stack.reverse().join('')
}

function extractBlocks(file: string, vars: Record<string, string>, placeholders: Set<string>) {
  const page = relative(docsDir, file).split('\\').join('/')
  const lines = readFileSync(file, 'utf8').split('\n')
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
      const headLines = countHeadLines(code)
      const body = code.split('\n').slice(headLines).join('\n')
      index++
      blocks.push({
        page,
        index,
        lang: tag,
        title: /title="([^"]+)"/.exec(meta)?.[1],
        startLine: i + 2,
        code,
        headLines,
        shape: detectShape(code, body),
        elided:
          new RegExp(elision.source, 'm').test(stripForShape(code)) ||
          /^\s*\/\/\s*(?:\.\.\.|…)\s*$/m.test(code),
        closers: closersFor(body),
      })
    }
    i = end
  }
  return { blocks, langCounts }
}

const blockFile = (block: Block, variant: string): string => {
  const ext = block.lang === 'tsx' ? 'tsx' : 'ts'
  const name = variant === 'module' ? `${block.index}.${ext}` : `${block.index}.${variant}.${ext}`
  return join(outDir, block.page.replace(/\.mdx$/, ''), name)
}

const importPath = (from: string, to: string): string => {
  const rel = relative(dirname(from), to).split('\\').join('/')
  return rel.startsWith('.') ? rel : `./${rel}`
}

const exportsAll = (block: Block, names: string[]): boolean =>
  names.every((name) =>
    new RegExp(
      `export\\s+(?:declare\\s+)?(?:const|let|var|function|class|async\\s+function)\\s+${name}\\b|export\\s*\\{[^}]*\\b${name}\\b`,
    ).test(block.code),
  )

/** The block a relative import names, by title: the nearest earlier block on the page first. */
function findTarget(block: Block, spec: string, names: string[], all: Block[]): Block | undefined {
  const exact = posix.normalize(posix.join(posix.dirname(block.title ?? 'evals/x.ts'), spec))
  const tail = spec.replace(/^(?:\.\.?\/)+/, '')
  const matches = (b: Block) =>
    b !== block &&
    b.shape === 'module' &&
    b.title !== undefined &&
    (b.title === exact || b.title === tail || b.title.endsWith(`/${tail}`)) &&
    exportsAll(b, names)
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

/** Points each relative import at the generated file of the block it names, or at a stub. */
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
      stubs.push({ spec, names })
      return `${lead}${quote}./${basename(blockFile(block, `stub${stubs.length}`))}${quote}`
    },
  )
  return { code, stubs, resolved }
}

/**
 * Every module the docs import without showing it exports environments, so a stub types each
 * name as `Environment`. A wrong guess surfaces as an error rather than hiding one, as `any` would.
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

/** Whether the code binds the name at the top level, by a declaration or an import. */
const bindsAtTopLevel = (code: string, name: string): boolean =>
  new RegExp(
    `^(?:export\\s+)?(?:const|let|var|class|(?:async\\s+)?function)\\s+${name}\\b|^import\\b[^;]*?[{,\\s]${name}[\\s,}][^;]*?\\bfrom\\b`,
    'm',
  ).test(code)

/**
 * The lines that give a fragment the names it uses but does not bind: an import for each reeval
 * export it names, and a declaration for each conventional name such as `c`.
 */
function fragmentPrelude(code: string, exported: Map<string, string>, types: string[]) {
  const stripped = stripForShape(code)
  const used = new Set(stripped.match(/(?<![.\w$])[A-Za-z_$][\w$]*/g) ?? [])
  const unbound = (name: string) => used.has(name) && !bindsAtTopLevel(code, name)
  const bySource = new Map<string, string[]>()
  for (const [name, source] of exported) {
    if (unbound(name)) bySource.set(source, [...(bySource.get(source) ?? []), name])
  }
  const declared = Object.entries(conventionalNames).filter(([name]) => unbound(name))
  const typeNames = [...new Set([...types, ...declared.map(([, type]) => type)])]
  const lines = [
    ...[...bySource].map(([source, names]) => `import { ${names.join(', ')} } from '${source}'`),
    ...(typeNames.length > 0 ? [`import type { ${typeNames.join(', ')} } from 'reeval'`] : []),
    ...declared.map(([name, type]) => `declare const ${name}: ${type}`),
  ]
  const notes = [
    ...(bySource.size > 0 ? ['reeval imports added'] : []),
    ...declared.map(([name]) => `\`${name}\` declared`),
  ]
  return { lines, notes }
}

function runTsc(): Diagnostic[] {
  const tsc = join(root, 'node_modules', '.bin', 'tsc')
  const result = spawnSync(tsc, ['-p', tsconfig, '--noEmit', '--pretty', 'false'], {
    cwd: root,
    encoding: 'utf8',
  })
  if (result.error) throw result.error
  const diagnostics: Diagnostic[] = []
  for (const line of `${result.stdout}${result.stderr}`.split('\n')) {
    const m = /^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/.exec(line)
    if (m) {
      const [, file = '', ln = '0', code = '', message = ''] = m
      diagnostics.push({ file: resolve(root, file), line: Number(ln), code, message })
    } else if (line.startsWith('  ') && diagnostics.length > 0) {
      const last = diagnostics.at(-1)
      if (last) last.message += `\n${line.trim()}`
    } else if (/error TS\d+/.test(line)) {
      throw new Error(`tsc reported an error outside the generated files: ${line}`)
    }
  }
  return diagnostics
}

const isSyntax = (code: string): boolean => /^TS1\d{3}$/.test(code)

/**
 * tsc skips semantic checks for the whole program while any file has a syntax error, so each run
 * moves the files that do not parse aside and runs again, until the rest of the program parses.
 */
function typecheck(): Diagnostic[] {
  const all: Diagnostic[] = []
  for (;;) {
    const diagnostics = runTsc()
    const unparsed = new Set(diagnostics.filter((d) => isSyntax(d.code)).map((d) => d.file))
    if (unparsed.size === 0) return [...all, ...diagnostics]
    all.push(...diagnostics.filter((d) => unparsed.has(d.file)))
    for (const file of unparsed) renameSync(file, `${file}.unparsed`)
  }
}

/** The last line of a diagnostic's chain, which names the cause. */
const deepest = (message: string): string => shorten(message.split('\n').at(-1) ?? '', 160)

const shorten = (text: string, max = 80): string =>
  text.length > max ? `${text.slice(0, max)}…` : text

/** A stable label for a diagnostic, so the same drift on many pages groups together. */
function errorKind(code: string, message: string): string {
  const lines = message.split('\n')
  if (isSyntax(code)) return `syntax: ${lines[0]}`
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
  return `${code}: ${shorten(lines[0] ?? '', 120)}`
}

interface Result {
  block: Block
  category: Category
  detail: string
  errors: Located[]
}

const callbackOverload = (e: Located): boolean =>
  e.code === 'TS2769' && e.message.includes('(helpers: ConfigHelpers)')

/**
 * For `defineConfig({ ... })`, tsc reports only the callback overload's error, which names the
 * object's first key whatever the bad key is. The `config-object` variant has the object overload
 * alone, so its errors name the key that fails.
 */
function preciseConfigErrors(byVariant: Map<string, Located[]>): Located[] {
  const moduleErrors = byVariant.get('module') ?? []
  if (!moduleErrors.some(callbackOverload)) return moduleErrors
  const precise = (byVariant.get('config-object') ?? []).filter(
    (p) => !moduleErrors.some((e) => e.where === p.where && e.message === p.message),
  )
  if (precise.length === 0) return moduleErrors
  return [...moduleErrors.filter((e) => !callbackOverload(e)), ...precise]
}

/** What a repaired variant needed, for the report. */
type RepairNotes = Map<string, string[]>

function classify(block: Block, byVariant: Map<string, Located[]>, notes: RepairNotes): Result {
  const moduleErrors = byVariant.get('module') ?? []
  if (moduleErrors.length === 0) return { block, category: 'ok', detail: '', errors: [] }
  if (block.shape === 'diff') {
    return { block, category: 'fragment', detail: 'diff, not checked', errors: [] }
  }
  const incomplete =
    block.shape !== 'module' ||
    moduleErrors.some((e) => isSyntax(e.code) || e.code === 'TS2304' || e.code === 'TS2552')
  if (!incomplete) {
    return { block, category: 'fails', detail: '', errors: preciseConfigErrors(byVariant) }
  }

  let variant = 'repaired'
  let context: Context | undefined
  if (block.shape === 'property-list' || block.shape === 'object-literal') {
    const ranked = contexts
      .map((ctx) => {
        const errors = byVariant.get(`as-${ctx.name}`) ?? []
        const mismatches = errors.filter((e) => e.message.includes(ctx.type)).length
        return { ctx, errors, mismatches }
      })
      .sort((a, b) => a.mismatches - b.mismatches || a.errors.length - b.errors.length)
    context = ranked[0]?.ctx
    variant = `as-${context?.name}`
  }
  const errors = byVariant.get(variant) ?? []
  const describe = [
    block.shape === 'module' ? 'module' : block.shape,
    ...(context ? [`as ${context.type}`] : []),
    ...(block.shape === 'list-items' ? ['in an array'] : []),
    ...(notes.get(variant) ?? []),
  ].join(', ')
  const real = errors.filter(
    (e) => !unresolvedName.has(e.code) && !(context && e.message.includes(context.type)),
  )
  if (real.length > 0) return { block, category: 'fails', detail: describe, errors: real }
  const missing = [
    ...new Set(errors.flatMap((e) => /Cannot find name '([^']+)'/.exec(e.message)?.[1] ?? [])),
  ]
  const outcome =
    errors.length === 0
      ? 'compiles'
      : missing.length > 0
        ? `needs ${missing.join(', ')} from the page`
        : 'no context fits'
  return { block, category: 'fragment', detail: `${describe}: ${outcome}`, errors }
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
  const repairNotes = new Map<Block, RepairNotes>()
  const stubbed: string[] = []
  const imports: string[] = []
  const exported = await pkgExports()

  for (const block of blocks) {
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
    const header: [string[], undefined] = [[`// ${at}`], undefined]
    const { code, stubs, resolved } = rewriteImports(block, blocks)
    for (const r of resolved) imports.push(`${at} ${r}`)
    emit('module', [header, [code.split('\n'), block.startLine]])
    stubs.forEach(({ spec, names }, i) => {
      stubbed.push(`${at} ${spec} { ${names.join(', ')} }`)
      emit(`stub${i + 1}`, [[stubSource(names).split('\n'), undefined]])
    })
    if (block.shape === 'diff') continue
    if (block.shape === 'module' && /\bdefineConfig\(\s*\{/.test(code)) {
      emit('config-object', [
        [
          [
            `// ${at}`,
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

    const all = blankElisions(code).split('\n')
    const head: [string[], number] = [all.slice(0, block.headLines), block.startLine]
    const bodyLines = all.slice(block.headLines)
    const bodyStart = block.startLine + block.headLines
    const notes: RepairNotes = new Map()
    const repairs = [
      ...(block.elided ? ['elisions blanked'] : []),
      ...(block.closers ? [`closed with ${block.closers}`] : []),
    ]
    if (block.shape === 'property-list' || block.shape === 'object-literal') {
      if (block.shape === 'object-literal') {
        const last = bodyLines.findLastIndex((line) => line.trim() !== '')
        bodyLines[last] = (bodyLines[last] ?? '').replace(/,\s*$/, '')
      }
      const [open, close] = block.shape === 'property-list' ? ['= {', '}'] : ['=', '']
      for (const ctx of contexts) {
        const prelude = fragmentPrelude(code, exported, [ctx.name])
        emit(`as-${ctx.name}`, [
          header,
          [prelude.lines, undefined],
          head,
          [[`export const fragment: ${ctx.type} ${open}`], undefined],
          [bodyLines, bodyStart],
          [[close], undefined],
        ])
        notes.set(`as-${ctx.name}`, [...prelude.notes, ...repairs])
      }
    } else {
      const prelude = fragmentPrelude(code, exported, [])
      const [open, close] =
        block.shape === 'list-items' ? ['export const items = [', ']'] : ['', '']
      emit('repaired', [
        header,
        [prelude.lines, undefined],
        head,
        [[open], undefined],
        [bodyLines, bodyStart],
        [[`${block.closers}${close}`], undefined],
      ])
      notes.set('repaired', [...prelude.notes, ...repairs])
    }
    repairNotes.set(block, notes)
  }

  const located = new Map<Block, Map<string, Located[]>>()
  for (const d of typecheck()) {
    const gen = generated.get(d.file.replace(/\.unparsed$/, ''))
    if (!gen) throw new Error(`diagnostic in an unknown file: ${d.file}`)
    const { block, variant, lineMap } = gen
    const mdxLine = lineMap[d.line - 1] ?? block.startLine
    const key = variant.startsWith('stub') ? 'module' : variant
    const byVariant = located.get(block) ?? new Map<string, Located[]>()
    byVariant.set(key, [
      ...(byVariant.get(key) ?? []),
      { where: `${docsLabel}/${block.page}:${mdxLine}`, code: d.code, message: d.message },
    ])
    located.set(block, byVariant)
  }

  const results = blocks.map((block) =>
    classify(block, located.get(block) ?? new Map(), repairNotes.get(block) ?? new Map()),
  )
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
    `Fences: ${countedLangs.map((l) => `${l}=${inputs.langCounts.get(l) ?? 0}`).join(' ')}; skipped: ${other
      .map(([l, n]) => `${l}=${n}`)
      .join(' ')}`,
  )
  out.push(`Placeholders replaced: ${[...inputs.placeholders].map((p) => `{{ ${p} }}`).join(', ')}`)
  out.push(
    `Blocks: ${results.length}  ok: ${inCategory('ok').length}  fails: ${fails.length} (${fails.filter((r) => r.detail !== '').length} of them fragments)  fragment: ${inCategory('fragment').length}`,
  )

  if (inputs.stubbed.length > 0) {
    out.push('', 'Imports of unshown files, stubbed as Environment:')
    for (const s of inputs.stubbed) out.push(`  ${s}`)
  }

  const groups = new Map<string, Set<string>>()
  for (const r of fails) {
    for (const e of r.errors) {
      const kind = errorKind(e.code, e.message)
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
    out.push(`  ${blockAt(r.block)} (block ${r.block.index})${r.detail ? ` ${r.detail}` : ''}`)
    for (const e of r.errors) out.push(`    ${e.where} ${e.code} ${deepest(e.message)}`)
  }

  out.push('', 'Fragments (not counted as failures):')
  for (const r of inCategory('fragment')) {
    out.push(`  ${blockAt(r.block)} (block ${r.block.index}) ${r.detail}`)
    if (verbose) {
      for (const e of r.errors) out.push(`    ${e.where} ${e.code} ${deepest(e.message)}`)
    }
  }

  if (verbose) {
    out.push('', 'Relative imports resolved to other blocks:')
    for (const i of inputs.imports) out.push(`  ${i}`)
  }
  console.log(out.join('\n'))
}

await main()
