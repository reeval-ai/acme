# Terminology proposals

## 0 Evaluation Harness

Change the tagline from "Evaluation runner for SDKs, CLIs, MCP servers, and docs." to "Evaluation harness for SDKs, CLIs, MCP servers, and docs." in src/cli-spec.ts (TAGLINE), packages/reeval/package.json and README.md.
It is copy only, with no breaking impact.
"Harness" is free to use now that agents are called agents, but the glossary's Harness entry ("the coding agent's program") must become "Agent harness" so the two meanings don't collide.

## 1 Suite

Add a suites list to defineConfig.
Profiles fold into it, and there is no separate suite file.

- Selection: include stays as discovery. A suite then selects from the included files by glob (files), tag (tags) or eval name (evals); with none of these it selects every included file.
- What a suite carries: trials, agents, budget, record and an optional default target. These replace a profile's defaults, its limit caps and its own settings.
- Running: reeval run smoke runs one suite. reeval run with no suite runs every included eval with the config's own settings.
- Record: the record gains suite.

It is breaking: profiles, defaultProfile (which becomes defaultSuite), --profile and REEVAL_PROFILE go away, and the record's profile becomes suite (migration).
PinnableKey and pin stay on evals to protect a key from a suite's caps.

```ts
// before: reeval.config.ts
export default defineConfig({
  include: ['evals/**/*.eval.ts'],
  agents: [claudeCode({ model: 'claude-sonnet-5' })],
  profiles: {
    pr: { limit: { runs: 1 }, budget: { attempts: 10 } },
    nightly: { defaults: { runs: 4 }, record: 'always' },
  },
})
// $ reeval run --profile pr
```

```ts
// after: reeval.config.ts
export default defineConfig({
  include: ['evals/**/*.eval.ts'],
  agents: [claudeCode({ model: 'claude-sonnet-5' })],
  suites: [
    defineSuite('pr', { tags: ['smoke'], trials: 1, budget: { trials: 10 }, target: regression() }),
    defineSuite('nightly', { files: ['evals/**'], trials: 4, record: 'always' }),
  ],
})
// $ reeval run pr        record: { suite: 'pr', … }
```

## 1.1 Capability Eval

To-be name: Capability target.
It names what capability() already is, a target on an eval, rather than a kind of suite.
"Capability eval" would wrongly suggest a separate type of eval.

capability(threshold, { blocking }) stays as it is: pass@k, non-blocking unless blocking: true, and still the default when nothing sets a target.

What's new is that a suite may set target as a default for the evals it selects that set none of their own, and an eval's own target always wins.

This is additive.
The record keeps target per eval, and gains targetFrom: 'eval' | 'suite' | 'default' so the source is visible.

```ts
// before: per eval only
export default defineEval({ target: capability(), task: async (c) => { … } })
// after: on the eval
export default defineEval({ target: capability(1, { blocking: true }), task: async (c) => { … } })
// after: as a suite default (reeval.config.ts)
suites: [defineSuite('explore', { tags: ['new'], target: capability() })]
```

## 1.2 Regression Eval

To-be name: Regression target, for the same reason as row 1.1.

regression(threshold) stays as it is: pass^k, and it always blocks.
A CI suite can set target: regression() once, so every eval it selects blocks on drift without each file repeating it.
An eval that has to differ, such as a new eval that is still exploratory, sets its own target, and its own target always wins.

This is additive, with the same targetFrom record field as row 1.1.

```ts
// before
export default defineEval({ target: regression(0.8), task: async (c) => { … } })

// after: on the eval
export default defineEval({ target: regression(0.8), task: async (c) => { … } })

// after: as a suite default; an eval setting target: capability() opts out
suites: [defineSuite('ci', { files: ['evals/ci/**'], trials: 3, target: regression() })]
```

## 2 Task

Keep reeval's names and map the industry term onto them; there is no rename in the API.

- The industry's "Task" is reeval's Eval. The Eval, declared with defineEval() in a *.eval.ts file, is the whole unit: a task plus its environment, graders and target. That matches the "Evaluation Harness" positioning.
- The task(c) function is the eval's task in the industry sense: the work each trial asks the agent to do.
- Glossary only: the glossary's "Task" entry (today, the text sent with c.send()) is renamed "prompt". A new "Task" entry points at the eval's task function and maps the industry term to Eval.

The impact is docs only (the glossary and the terms-mapping page).
API, config, CLI and record are unchanged, so there is no code sample.

## 2.3 Oracle

Add an oracle: a deterministic reference solution declared on the eval, run in place of the agent to prove the eval is solvable and its graders pass.
It replaces using fakeAgent() for validation; fakeAgent() stays for testing reeval itself.
The change is additive.
The oracle's API, how a run invokes it and how the record marks its trials are still to be decided.

```ts
// before: validate with a fake agent that writes canned files
export default defineEval({
  agents: [fakeAgent({ files: { 'styles.css': ':root { --brand: #d97757 }' } })],
  task: async (c) => { await c.send('Add the brand color') },
})

// after
export default defineEval({
  oracle: ..., // oracle API TBD
  task: async (c) => { await c.send('Add the brand color') },
})
```

## 3.1 Agent Harness

There is no wrapper.
Each factory in reeval/agent (claudeCode(), cursor(), pi(), …) returns an Agent and is named after the harness it drives.
"Harness" means the adapter inside the returned agent.
User code doesn't change.

The rename is in the types and the record:

- HarnessDescriptor becomes Agent, HarnessOption becomes AgentsOption, and kind becomes harness.
- The record's cell harnessKind plus model become agent: { id, harness, model }. That is a migration with a schemaVersion bump.
- The glossary defines Harness as "the adapter an agent drives".

The data contract (src/contract/harness.ts) and the Python SDK follow the field rename.
The string form 'claude-code:claude-sonnet-5' and cell keys are unchanged.

model (row 3.2) needs nothing new.
It is already a required option on every real factory (fakeAgent aside), and the record stores it as the cell's model, which moves to agent.model with this change.

```ts
// before: user code is unchanged
agents: [claudeCode({ model: 'claude-sonnet-5', effort: 'high' })]
// type HarnessDescriptor = { kind: 'claude-code', model, effort, … }
// record: cells[] = [{ harnessKind: 'claude-code', model: 'claude-sonnet-5', … }]

// after
agents: [claudeCode({ model: 'claude-sonnet-5', effort: 'high' })]
// type Agent = { harness: 'claude-code', model, effort, … }
// record: cells[] = [{ agent: { id: 'claude-code:claude-sonnet-5', harness: 'claude-code', model: 'claude-sonnet-5' }, … }]
```

## 4 Variant

Make variants a top-level field of the eval instead of a key under compare.
A variant is still an environment run as its own cell.
Today compare.agents limits which agents run the variants; after the change, comparing agents is expressed by listing them in agents, with no separate key.
This breaks compare in the API, the plan contract and the Python SDK.
In the record, evals[].compare becomes evals[].baseline plus each cell's role.

```ts
// before
compare: { control: page, variants: [withSkill], agents: ['claude-code'] }
// after
baseline: page,
variants: [withSkill],
```

> ehesp: unsure whether this is wise. The compare key make the intent obvious, without it, there's no explciit "comparison" name.

## 4 Baseline

Rename control to baseline everywhere: the option, CellRole 'control' (which becomes 'baseline'), CLI and UI text, and the docs' voice rules.
The record already writes compare.baseline.
Only the cell role value and the control_* columns in history.db change.

```ts
// before
compare: { control: page, variants: [withSkill] }
// record: cells[].role === 'control'

// after
baseline: page, variants: [withSkill]
// record: cells[].role === 'baseline'
```

## 5 Run

reeval run keeps its name.
What changes is that runs stops meaning "attempts per cell" and becomes trials (row 5.3), so "run" means only one invocation and its record.
This is breaking for the runs option, --runs <n> and PinnableKey 'runs'.
A profile's limit.runs becomes a suite's trials (row 1).
reeval run <suite> picks a suite, and with no suite named it runs everything included.

```bash
# before
reeval run brand --runs 4
# after
reeval run brand --trials 4
```

## 5.3 Trial

Rename Attempt to Trial and runs to trials, keeping { bestOf }:

- AttemptContext becomes TrialContext.
- evals[].attempts[] becomes evals[].trials[], and AttemptRecord becomes TrialRecord.
- The trial id keeps its form, <cell key>#<n>.
- budget.attempts becomes budget.trials.

This is breaking for the API, the CLI text, the reeval query views and tables (attempts becomes trials), the studio API and the record (schemaVersion bump plus migration).

```ts
// before
export default defineEval({ runs: 4, task: async (c: AttemptContext) => { … } })
// record: evals[].attempts[] = [{ id: 'claude-code:claude-sonnet-5#1', … }]

// after
export default defineEval({ trials: 4, task: async (c: TrialContext) => { … } })
// record: evals[].trials[] = [{ id: 'claude-code:claude-sonnet-5#1', … }]
```

## 5.3.2 Outcome

Free the name "outcome" for the trial's final state, and rename today's pass/fail outcome field to result.
The final state groups the fields now spread across the trial record into one outcome object: changedFiles, files and artifacts.
This is breaking in the record (the old outcome value moves to result, and changedFiles and files move under outcome), in reeval query columns and in the glossary.

```ts
// before: an attempt in the record
{ outcome: 'pass', score: 1, changedFiles: [...], files: { trajectory: '…', … } }

// after: a trial in the record
{ result: 'pass', score: 1, outcome: { changedFiles: [...], files: { trajectory: '…' }, artifacts: [...] } }
```

## 6 Constraint

No API change.
A constraint is a grader: defineGrader makes one, and defineGraders makes several that share one grade, each with its own score, weight and required.
"Constraint" stays a glossary term for what a grader checks, not an API name.
Only the leftover "check" wording goes: the assertion table header check becomes grader, and CheckVerdict becomes GraderVerdict.

## 6.1 Deterministic Grader

Name the deterministic grader kind deterministic (today it is code, plus builtin for reeval/graders' helpers), and rename the secret routing to: 'checks' to to: 'task'.
It still means setup steps and c.exec only, hidden from the agent; to: 'agent' stays the default.
Graders never see environment secrets: a grader's env is a separate sandbox of its own.
The behavior is unchanged, so it is a rename only, breaking for secret.fromEnv(..., { to }), Grader.kind, the record's env.secrets routing and the docs on secret visibility.

```ts
// before
defineEnvironment('sdk', ({ secret }) => ({
  env: { SDK_API_KEY: secret.fromEnv('SDK_API_KEY', { to: 'checks' }) },
}))
// Grader.kind: 'code' | 'judge' | 'builtin'

// after
defineEnvironment('sdk', ({ secret }) => ({
  env: { SDK_API_KEY: secret.fromEnv('SDK_API_KEY', { to: 'task' }) },
}))
// Grader.kind: 'deterministic' | 'model' | 'paired'
```

## 6.2 Model Grader

Rename the judge grader to a model grader: judge() becomes modelGrader() and kind: 'judge' becomes 'model'.
The config key judge becomes modelGrader, and the record's judgements become grades[] of kind: 'model'.
It is a rename only, so it breaks the import, the config key and record readers.

```ts
// before
import { judge } from 'reeval/graders'
graders: [judge('Is Genkit recommended?', { inputs: { output: true } })]
// config: judge: { model: 'typesafe-ai/jev-1.14.0' }

// after
import { modelGrader } from 'reeval/graders'
graders: [modelGrader('Is Genkit recommended?', { inputs: { output: true } })]
// config: modelGrader: { model: 'typesafe-ai/jev-1.14.0' }
```

> ehesp: See 6.3.

## 6.3 Comparative Grader

Move pairwise questions (questions with across) into graders as pairedGrader(), which compares two trials and can gate.
A pair's win share can fail the variant cell, as lift() does.
Questions without across stay as questions, since they only annotate.
It is breaking: across questions move, pairwise answers[] in the record become grades[] of kind: 'paired', and across: 'harness' becomes 'agent'.

```ts
// before
questions: [{ question: 'Which multiply() is easier to read?', across: 'harness', diff: true }]

// after
graders: [pairedGrader('Which multiply() is easier to read?', { across: 'agent', diff: true, minWinShare: 0.6 })]
```

> ehesp: don't love the names of these? what about something still aligned to a judge?
>
> ```ts
> import { judge } from 'reeval/graders'
>
> graders: [
>   judge('Is Genkit recommended?'),
>   judge.pairwise('Which multiply() is easier to read?', { across: 'agent', minWinShare: 0.6 }),
> ]
> ```

## 7 Analysis

> ehesp: unsure on most of this.

Make "analysis" the name of the statistical layer, and rename the LLM write-up to "explanation" so that reeval explain writes one:

- The analysis config key becomes explain.
- AnalysisDoc becomes Explanation.
- .reeval/analysis/ becomes .reeval/explain/.

The new analysis key, in the config or on an eval, holds the reporting settings that today sit in compare flags and summary output.
Pass/fail rules such as minLift move into target instead (row 7.3).
It is breaking for the config, a persisted shape (AnalysisDoc, with a migration) and reeval explain's files.

```ts
// before
// reeval.config.ts
defineConfig({
  analysis: { model: 'anthropic/claude-sonnet-5' },  // reeval explain's model
})

// page.eval.ts
defineEval({
  compare: { control: page, variants: [withSkill], minLift: 0.2 },
})

// after
// reeval.config.ts
defineConfig({
  explain: { model: 'anthropic/claude-sonnet-5' },
  analysis: { k: [1, 3] },                           // pass@k values to report
})

// page.eval.ts
defineEval({
  target: [regression(), lift({ min: 0.2 })],
  baseline: page,
  variants: [withSkill],
})
```

## 7.1 Metric

Add one metrics rollup per (eval, agent, variant) cell over its k trials.
It replaces ScoreSummary (meanScore, passAtK, passHatK) and the effort figures in src/view/effort.ts.
"Metric" is free again now that the metric() target is gone; old records that hold kind: 'metric' are migrated to a threshold() target.
It is breaking in the record: cells[].scores and the effort columns become cells[].metrics.

```ts
// before: the run record
{
  cells: [{ key: '…', scores: { meanScore: 0.5, passAtK: 1, passHatK: 0 } }],
}

// after: the run record
{
  cells: [{
    key: '…',
    metrics: {
      passRate: 0.5, passAtK: { 1: 0.5, 3: 0.83 }, passHatK: 0,
      steps: 12, durationMs: 81000, costUsd: 0.42, costPerSuccess: 0.84,
    },
  }],
}
```

## 7.1.1 pass@k

Add the general unbiased pass@k estimator over n trials with c passes, 1 − C(n−c, k) / C(n, k), for each k in analysis.k.
Today's passAtK is just "any of the k passed", and pass_at_1 is history.db's pass-rate column.
The change is additive in metrics.passAtK.
The pass_at_1 columns become pass_rate, which is breaking for reeval query users.

```ts
// before: only "did any of the k pass"
// run record
{ cells: [{ scores: { passAtK: 1 } }] }          // history.db: pass_at_1 REAL

// after
// reeval.config.ts (or on one eval in defineEval)
defineConfig({ analysis: { k: [1, 3] } })

// run record
{ cells: [{ metrics: { passAtK: { 1: 0.5, 3: 0.83 } } }] }   // history.db: pass_rate REAL, pass_at_k JSON
```

## 7.1.3 Steps

Report steps (the number of tool calls plus turns) as a median over passing trials, alongside today's per-trial counts.
The data is already recorded as activity.tools, activity.llmCalls and turns; only the rollup is new.
That makes it additive in metrics.steps.
The effort table's tool-call column counts passes and fails today; after the change it reads passing trials only.

```ts
// before: per attempt only; effort mixes passes and fails
// run record
{ attempts: [{ activity: { tools: 9, llmCalls: 4 }, turns: [...] }] }

// after: per cell, over passing trials
// run record
{ cells: [{ metrics: { steps: 12 } }] }
```

## 7.1.3 Duration

Report wall-clock duration as a median over passing trials.
The per-trial durationMs stays.
Additive in metrics.durationMs.
The effort "time" column switches to passing trials.

```ts
// before
// run record
{ attempts: [{ durationMs: 81000 }] }            // effort time: passes and fails

// after
// run record
{ cells: [{ metrics: { durationMs: 81000 } }] }  // median over passing trials
```

## 7.1.3 Cost per Success

Add total cell spend divided by passing trials, and null when none passed.
It is additive in metrics.costPerSuccess, in the results table and in a reeval query column.

```ts
// before: none (sum attempts[].cost by hand)
// after
// run record
{ cells: [{ metrics: { costUsd: 0.42, costPerSuccess: 0.84 } }] }
```

## 7.3 Regression Gate

Keep target as the one pass/fail field and fold the other rules into it, so that "the gate" is simply an eval's target.
It is set on the eval, or by default from its suite (rows 1.1 and 1.2).

- capability() (pass@k) and regression() (pass^k) stay as they are.
- threshold(rate) gates on pass rate, covering what a runs: { bestOf } share and the removed metric() did.
- lift({ min }) replaces compare.minLift and applies to the variant cells.

A list combines them.
Only compare.minLift is removed, so that is the breaking part.
The record's cells[].gate stays and gains the lift rule.

```ts
// before
// page.eval.ts
defineEval({
  target: regression(0.8),
  compare: { control: page, variants: [withSkill], minLift: 0.2 },
})

// after
// page.eval.ts
import { defineEval, lift, regression } from 'reeval'
defineEval({
  target: [regression(0.8), lift({ min: 0.2 })],
  baseline: page,
  variants: [withSkill],
})
```

> ehesp: new api here, one to be aware of...
