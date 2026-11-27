import { type ChildProcess, spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const SERVER_PACKAGE = new URL('../../node_modules/@acme/server/', import.meta.url)
const LISTENING = /acme-server listening on (http:\/\/\S+)\r?\n/
const START_TIMEOUT_MS = 10_000

/** A running local Acme emulator. */
export interface Emulator {
  /** The emulator's origin, such as `http://127.0.0.1:53124`. */
  url: string
  /** Stops the emulator and waits for its process to exit. */
  stop(): Promise<void>
}

/**
 * Starts the local Acme emulator (`acme-server` from `@acme/server`) on a free port.
 *
 * @returns The running emulator. Call `stop()` when the tests are done.
 */
export async function startEmulator(): Promise<Emulator> {
  const manifest = JSON.parse(await readFile(new URL('package.json', SERVER_PACKAGE), 'utf8'))
  const bin = new URL(manifest.bin['acme-server'], SERVER_PACKAGE)
  // The bin runs under this Node directly, not through the .bin shim, so stop() kills the server.
  const child = spawn(process.execPath, [fileURLToPath(bin)], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  // SIGTERM from a stopped test runner skips after(), which would leave the emulator running.
  process.once('SIGTERM', () => {
    child.kill('SIGKILL')
    process.kill(process.pid, 'SIGTERM')
  })
  const url = await listeningUrl(child)
  return { url, stop: () => stop(child) }
}

function listeningUrl(child: ChildProcess): Promise<string> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    let settled = false
    const settle = () => {
      settled = true
      clearTimeout(timer)
    }
    const fail = (reason: string) => {
      if (settled) return
      settle()
      child.kill('SIGKILL')
      reject(
        new Error(`acme-server did not start: ${reason}\nstdout: ${stdout}\nstderr: ${stderr}`),
      )
    }
    const timer = setTimeout(
      () => fail(`no listening line in ${START_TIMEOUT_MS} ms`),
      START_TIMEOUT_MS,
    )
    child.stdout?.setEncoding('utf8')
    child.stderr?.setEncoding('utf8')
    child.stdout?.on('data', (chunk: string) => {
      if (settled) return
      stdout += chunk
      const match = LISTENING.exec(stdout)
      if (match?.[1]) {
        settle()
        resolve(match[1])
      }
    })
    child.stderr?.on('data', (chunk: string) => {
      stderr += chunk
    })
    child.once('error', (error) => fail(error.message))
    child.once('exit', (code, signal) => fail(`it exited with ${signal ?? `code ${code}`}`))
  })
}

function stop(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve()
  return new Promise((resolve) => {
    const force = setTimeout(() => child.kill('SIGKILL'), 5_000)
    child.once('exit', () => {
      clearTimeout(force)
      resolve()
    })
    child.kill('SIGTERM')
  })
}
