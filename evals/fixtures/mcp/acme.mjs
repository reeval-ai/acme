#!/usr/bin/env node
// acme-mcp on stdio, with a new acme_test_ key: every MCP session starts from the seed data.
process.env.ACME_API_KEY = `acme_test_${crypto.randomUUID()}`
await import('../vendor/acme-mcp/dist/bin.mjs')
