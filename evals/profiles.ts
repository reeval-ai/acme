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
 * Every profile but `track` runs in Docker. `oracle` and `canary` check the graders with fake
 * agents: the oracle writes the right solution, and the canary passes the idempotency key as a
 * second argument. `track` records every run.
 */
export const profiles = {
  // ANTHROPIC_API_KEY, for the agent and the judge
  'claude-code': inDocker(claudeCode({ model: 'claude-sonnet-5' }), 'anthropic/claude-sonnet-5'),
  // CURSOR_API_KEY, and GOOGLE_GENERATIVE_AI_API_KEY for the judge
  cursor: inDocker(cursor({ model: 'composer-2.5' }), 'google/gemini-3.8-flash'),
  // OPENAI_API_KEY, for the agent and the judge
  codex: inDocker(codex({ model: 'gpt-5.6-luna' }), 'openai/gpt-6-luna'),
  // Docker, no key: every grader must pass
  oracle: { defaults: { agents: oracle, sandbox: docker() } },
  // Docker, no key: `succeeded:npm test` must fail
  canary: {
    defaults: {
      agents: fakeAgent({
        files: { 'src/checkout.ts': fakeFile('checkout-route-canary/src/checkout.ts') },
        text: 'I implemented POST /api/checkout in src/checkout.ts.',
      }),
      sandbox: docker(),
    },
  },
  track: { record: 'always' },
} satisfies Record<string, Profile>
