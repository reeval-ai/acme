#!/usr/bin/env node
// acme-mcp on stdio, against its own acme-server on a free loopback port. The server's state lives
// as long as this process, so every trial's MCP session starts from the seed data.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const START_TIMEOUT_MS = 20_000
const LISTENING = /acme-server listening on (http:\/\/\S+)/

const bin = (path) => fileURLToPath(new URL(path, import.meta.url))

const server = spawn(process.execPath, [bin('../vendor/acme-server/dist/node.mjs')], {
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1' },
  // The server's stdout must never reach ours: stdout is the MCP channel.
  stdio: ['ignore', 'pipe', 'inherit'],
})

let mcp
const stopAll = (code) => {
  mcp?.kill('SIGTERM')
  server.kill('SIGTERM')
  process.exitCode = code
}

const timer = setTimeout(() => {
  console.error('acme.mjs: acme-server did not start')
  stopAll(1)
}, START_TIMEOUT_MS)

server.on('exit', (code) => {
  if (!mcp) {
    clearTimeout(timer)
    console.error(`acme.mjs: acme-server exited (${code}) before it listened`)
    process.exitCode = 1
  } else if (mcp.exitCode === null && mcp.signalCode === null) {
    console.error(`acme.mjs: acme-server exited (${code}) while acme-mcp ran`)
    stopAll(1)
  }
})

let buffered = ''
server.stdout.on('data', (chunk) => {
  if (mcp) return
  buffered += chunk.toString()
  const match = LISTENING.exec(buffered)
  if (!match) return
  clearTimeout(timer)
  mcp = spawn(process.execPath, [bin('../vendor/acme-mcp/dist/bin.mjs')], {
    env: {
      ...process.env,
      ACME_BASE_URL: match[1],
      ACME_API_KEY: process.env.ACME_API_KEY ?? 'acme_test_eval',
    },
    stdio: 'inherit',
  })
  mcp.on('exit', (code) => {
    server.kill('SIGTERM')
    process.exitCode = code ?? 1
  })
})

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stopAll(0))
