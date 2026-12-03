import { readFileSync } from 'node:fs'
import type { ReevalConfig } from 'reeval'
import type { Agent } from 'reeval/agent'
import { claudeCode, codex, cursor, fakeAgent } from 'reeval/agent'
import { docker } from 'reeval/sandbox'
import { explain } from './explain.ts'

const inDocker = (agent: Agent, judge: string): Partial<ReevalConfig> => ({
  agents: agent,
  sandbox: docker(),
  judge: { model: judge },
  explain: { ...explain, model: judge },
  record: 'always',
})

/** A file of `evals/fixtures/fake/`, for the fake agent and the oracles. */
export const fakeFile = (path: string) =>
  readFileSync(new URL(`./fixtures/fake/${path}`, import.meta.url), 'utf8')

/**
 * The default agent with no keys: it changes nothing and replies `Done.`, so an eval passes only
 * through its oracles (`reeval run --oracle`).
 */
export const neutral = fakeAgent({})

/** Real agents, chosen with `REEVAL_AGENT=<name>`. Each runs in Docker and records every run. */
export const AGENTS: Record<string, Partial<ReevalConfig>> = {
  // ANTHROPIC_API_KEY, for the agent and the judge
  'claude-code': inDocker(claudeCode({ model: 'claude-sonnet-5' }), 'anthropic/claude-sonnet-5'),
  // CURSOR_API_KEY, and GOOGLE_GENERATIVE_AI_API_KEY for the judge
  cursor: inDocker(cursor({ model: 'composer-2.5' }), 'google/gemini-3.8-flash'),
  // OPENAI_API_KEY, for the agent and the judge
  codex: inDocker(codex({ model: 'gpt-5.6-luna' }), 'openai/gpt-6-luna'),
}

/** The config of the real agent `REEVAL_AGENT` names, or an empty object when it is unset. */
export function realAgent(name = process.env.REEVAL_AGENT): Partial<ReevalConfig> {
  if (!name) return {}
  const preset = AGENTS[name]
  if (!preset) {
    throw new Error(
      `Unknown REEVAL_AGENT "${name}". Choose one of: ${Object.keys(AGENTS).join(', ')}`,
    )
  }
  return preset
}
