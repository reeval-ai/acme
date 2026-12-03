/**
 * Lists the docs regions of the repository, and fails on a malformed, unbalanced, nested or
 * duplicate marker. A region is the lines between `// #region <name>` and `// #endregion`.
 *
 * Usage: `node --experimental-strip-types scripts/docs-regions.ts [--print <name>]`. `--print`
 * writes the region's text, without its marker lines and dedented, ready to paste.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** A region: its name, its file, and the 1-based line of its `#region` marker. */
export interface Region {
  name: string
  file: string
  line: number
  /** The lines between the markers, as written. */
  body: string[]
}

/** A marker problem at a file and 1-based line. */
export interface Problem {
  file: string
  line: number
  message: string
}

const SOURCE = /\.(?:[cm]?[jt]s|[jt]sx)$/
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const OPEN = /^\s*\/\/ #region (\S+)$/
const CLOSE = /^\s*\/\/ #endregion$/
const MARKER_LIKE = /^\s*\/\/\s*#\s*(?:end)?region\b/

/** Reads the regions of the given files, and the problems of their markers. */
export function scanRegions(files: { path: string; text: string }[]): {
  regions: Region[]
  problems: Problem[]
} {
  const regions: Region[] = []
  const problems: Problem[] = []
  for (const { path, text } of files) {
    let open: Region | undefined
    text.split(/\r?\n/).forEach((content, index) => {
      const line = index + 1
      const opening = OPEN.exec(content)
      if (opening) {
        const name = opening[1] as string
        if (open) {
          problems.push({ file: path, line, message: `#region ${name} is inside ${open.name}` })
          return
        }
        if (!NAME.test(name)) {
          problems.push({ file: path, line, message: `#region ${name} is not kebab-case` })
        }
        open = { name, file: path, line, body: [] }
      } else if (CLOSE.test(content)) {
        if (!open) {
          problems.push({ file: path, line, message: '#endregion has no #region' })
          return
        }
        if (open.body.every((body) => body.trim() === '')) {
          problems.push({ file: path, line: open.line, message: `#region ${open.name} is empty` })
        }
        regions.push(open)
        open = undefined
      } else if (MARKER_LIKE.test(content)) {
        problems.push({
          file: path,
          line,
          message: `malformed marker: write "// #region <name>" or "// #endregion"`,
        })
      } else {
        open?.body.push(content)
      }
    })
    if (open) {
      problems.push({ file: path, line: open.line, message: `#region ${open.name} never ends` })
    }
  }

  const first = new Map<string, Region>()
  for (const region of regions) {
    const earlier = first.get(region.name)
    if (earlier) {
      problems.push({
        file: region.file,
        line: region.line,
        message: `#region ${region.name} is also at ${earlier.file}:${earlier.line}`,
      })
    } else {
      first.set(region.name, region)
    }
  }
  return { regions, problems }
}

/** A region's body without its leading and trailing blank lines, dedented by its least indent. */
export function regionText(region: Region): string {
  const lines = [...region.body]
  while (lines.length > 0 && lines[0]?.trim() === '') lines.shift()
  while (lines.length > 0 && lines.at(-1)?.trim() === '') lines.pop()
  const indents = lines
    .filter((line) => line.trim() !== '')
    .map((line) => line.length - line.trimStart().length)
  const indent = Math.min(...indents)
  return `${lines.map((line) => line.slice(indent).trimEnd()).join('\n')}\n`
}

/** The source files git tracks or would track in `root`, as paths relative to it. */
function sourceFiles(root: string): string[] {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
  return out
    .split('\n')
    .filter((path) => SOURCE.test(path))
    .sort()
}

function main(args: string[]): number {
  const print = args[0] === '--print' ? args[1] : undefined
  if (args.length > 0 && (print === undefined || args.length !== 2)) {
    console.error('Usage: docs-regions.ts [--print <name>]')
    return 2
  }

  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const files = sourceFiles(root).map((path) => ({
    path,
    text: readFileSync(join(root, path), 'utf8'),
  }))
  const { regions, problems } = scanRegions(files)
  if (problems.length > 0) {
    for (const p of problems) console.error(`${p.file}:${p.line}: ${p.message}`)
    return 1
  }

  if (print !== undefined) {
    const region = regions.find((r) => r.name === print)
    if (!region) {
      console.error(`No region "${print}". Run docs-regions.ts to list them.`)
      return 1
    }
    process.stdout.write(regionText(region))
    return 0
  }

  const width = Math.max(0, ...regions.map((r) => r.name.length))
  for (const r of regions) console.log(`${r.name.padEnd(width)}  ${r.file}:${r.line}`)
  console.log(`${regions.length} regions`)
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exitCode = main(process.argv.slice(2))
