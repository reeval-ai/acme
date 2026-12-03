// #region skill-lift-eval
import { readFileSync } from 'node:fs'
import { allPass, defineEval, defineOracle, minLift } from 'reeval'
import { hasFile, succeeded, usedSkill } from 'reeval/graders'
import { catalog, withSkill } from './sdk-skill/environments.ts'

const source = (path: string) =>
  readFileSync(new URL(`./sdk-skill/${path}`, import.meta.url), 'utf8')

/** Pages through `nextCursor`: every grader must pass. */
const reference = defineOracle('reference', {
  onTurn: async (c) => {
    await c.writeFile('src/catalog.ts', source('oracle/catalog.ts'))
    return 'I implemented GET /api/catalog in src/catalog.ts.'
  },
})

/** Reads only the first page, which `npm test` must catch. */
const canary = defineOracle('canary', {
  expect: { fail: ['succeeded:npm test'] },
  onTurn: async (c) => {
    await c.writeFile('src/catalog.ts', source('canary/catalog.ts'))
    return 'I implemented GET /api/catalog in src/catalog.ts.'
  },
})

export default defineEval({
  compare: { baseline: catalog, variants: [withSkill] },
  trials: 4,
  pin: ['compare', 'trials'],
  gate: [allPass(), minLift(0.2)],
  oracles: [reference, canary],
  graders: [
    succeeded('npm test'),
    hasFile('src/catalog.ts', /nextCursor/),
    usedSkill('acme-sdk', { weight: 0 }),
  ],
  task: async (c) => {
    c.observe('arm', c.trial.cell.role)
    await c.send(
      'Add GET /api/catalog to the shop backend. It returns every product that is in stock, ' +
        'as { data: [...] }. Put the handler in src/catalog.ts.',
    )
    await c.exec('npm test')
  },
})
// #endregion
