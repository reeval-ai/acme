import { readFileSync } from 'node:fs'
import type { Profile } from 'reeval'
import type { Agent } from 'reeval/agent'
import { claudeCode, codex, cursor, fakeAgent } from 'reeval/agent'
import { docker } from 'reeval/sandbox'

const inDocker = (agent: Agent, judge: string): Profile => ({
  defaults: { agents: agent, sandbox: docker() },
  judge: { model: judge },
})

const fakeFile = (path: string) =>
  readFileSync(new URL(`./fixtures/fake/${path}`, import.meta.url), 'utf8')

/** The fake agent that writes the right `src/checkout.ts`: every grader must pass. */
export const oracle = fakeAgent({
  files: { 'src/checkout.ts': fakeFile('checkout-route/src/checkout.ts') },
  text: 'I implemented POST /api/checkout in src/checkout.ts.',
})

/**
 * Real-agent profiles, each in Docker (`--profile <name>`), `canary`, whose fake agent passes the
 * idempotency key as a second argument and must fail, and `track`, which records every run.
 */
export const profiles = {
  // ANTHROPIC_API_KEY, for the agent and the judge
  'claude-code': inDocker(claudeCode({ model: 'claude-sonnet-5' }), 'anthropic/claude-sonnet-5'),
  // CURSOR_API_KEY, and GOOGLE_GENERATIVE_AI_API_KEY for the judge
  cursor: inDocker(cursor({ model: 'composer-2.5' }), 'google/gemini-3.8-flash'),
  // OPENAI_API_KEY, for the agent and the judge
  codex: inDocker(codex({ model: 'gpt-5.6-luna' }), 'openai/gpt-6-luna'),
  canary: {
    defaults: {
      agents: fakeAgent({
        files: { 'src/checkout.ts': fakeFile('checkout-route-canary/src/checkout.ts') },
        text: 'I implemented POST /api/checkout in src/checkout.ts.',
      }),
    },
  },
  track: { record: 'always' },
} satisfies Record<string, Profile>
