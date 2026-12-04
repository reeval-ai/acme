# Eval conventions

Each eval backs TypeScript snippets in the reeval docs. These rules keep the evals independent, so
one agent can write each eval without touching another's files.

## Layout

- The eval is `evals/<name>.eval.ts`. Its own files go in `evals/<name>/`: `fixtures/`, `hidden/`,
  `oracle/` and `canary/`, as needed. An environment that only this eval uses goes in
  `evals/<name>/environments.ts`.
- `fixtures/`, `hidden/`, `oracle/` and `canary/` hold the files the trial sees, so the root
  typecheck skips them. Keep their real extensions (`.ts`, not `.ts.txt`).
- `checkout-route` stays where it is.

## Region markers

```ts
// #region <name>
...
// #endregion
```

A region is the excerpt a docs page shows. A pinned link is a GitHub link to fixed lines of a
file at a pinned commit.

1. A region is the excerpt a page needs. Several sibling regions may sit in one file. A region
   need not start at its imports. Regions do not nest.
2. A region is contiguous and closes every bracket it opens: a whole file, a whole statement, a
   whole property, or a run of whole list items.
3. No `// ...`. No source file contains it, and the docs writer adds none. When a page needs two
   parts of a file, it shows two blocks.
4. A file has either one whole-file region (when a page shows the whole file) or sibling regions.
   A page that needs a few lines from inside a whole-file region gets a pinned link to those
   lines.
5. A one-line point has no region. It gets a pinned link.
6. Names are kebab-case and unique in the repository. A whole-file region keeps its current name.
   A sibling region is `<prefix>-<point>`, for example `tdd-first-turn`.
7. Imports: a whole-file region starts at the imports, and the file imports only what a reader
   needs. Other regions show no imports. A statement fragment must not use a module-level name
   that it does not bind, so inline prompt strings.
8. Test plumbing lives in files that hold no region: oracles, reply parsing, helpers that read
   files, server start-up, setup for keyless runs.
9. A detail that exists only for testing stays in an excerpt only when the page needs the line,
   with one comment that states the true reason. The standard one:
   `// weight: 0 records the grade without scoring it: an oracle makes no tool calls, so it cannot pass this.`
10. A comment in a region states a reeval rule the reader needs. Build notes and keyless notes go
    in this file.
11. The docs readers cannot open acme. A region must read alone: it shows nothing outside the
    page's point, and it uses no local path, helper or constant the page does not show. It may
    import an environment or a grader from another file when the page says in one sentence what
    it is. Put plumbing such as vendored packages, keys and URLs in a script or a file the region
    does not show.
12. The docs never link to acme. They name acme once per page, as an example platform with an API,
    a CLI, an MCP server and an SDK.
13. Oracles are test plumbing. In a whole-eval region, put `// #docs-hide` on its own line above
    the oracle import and above the `oracles:` line. `pnpm docs:regions --print` leaves out each
    `// #docs-hide` line and the line after it, which must be one whole line.

`pnpm docs:regions` lists every region, and `pnpm docs:regions --print <name>` prints one.

## Helper files

- `evals/<name>/oracles.ts`, `graders.ts` and other helpers hold no region, unless a docs page
  shows that file.
- Oracles load host files with `c.file()` only. Its path is relative to the file that defines the
  oracle.

## Oracles, gate and keys

- Every eval has a `defineOracle` reference that passes every grader, and a canary that fails.
  The canary's `expect: { fail: [...] }` names the grader that must catch it.
- Set the gate in the eval: `gate: allPass()`, unless the eval needs another.
- The reader's config is `reeval.project.config.ts`. It holds real values: the real agent, judge
  and explain model. `reeval.config.ts` wraps it, and `runMode()` in `evals/agents.ts` lays the
  run mode over it.
- With `REEVAL_AGENT` unset, `runMode()` swaps in the fakes, so a run needs no keys. The agent is
  the neutral fake agent. It changes nothing, so an eval passes only through its oracles. The
  sandbox is `fakeSandbox()`, the judge is `fakeJudge` and the explain model is `fakeExplain`.
  Oracles run on the config's sandbox. A run still needs the network, to reach the Acme API.
- Real agents run only with `REEVAL_AGENT`. `claude-code` runs the project config's agent and
  judge in Docker. `cursor` and `codex` also swap the agent, the judge and the explain model.
- No oracle can pass `ran`, `withinLimits`, `calledMcp` or `usedSkill`: an oracle makes no tool
  calls. Give them `weight: 0` with the standard comment of rule 9 under "Region markers".
- Do not add an agent to an eval or to `evals/agents.ts`. The one exception is `agent-matrix`,
  which pins real agents with `pin: ['agents']` to show a harness comparison. Without keys it is
  checked with `--dry-run` and `--oracle` only.

## Shared environments

Import them from `evals/environments.ts`. Run `pnpm evals:artifacts` first: it builds the
packages and writes `evals/vendor/`, which they copy. `evals/vendor/` is not committed.

Every eval uses the deployed Acme API. `ACME_BASE_URL` in `evals/acme-api.ts` is its origin. No
eval installs or starts a local server. Each `acme_test_` key has its own data, which starts from
the seed and persists across runs, so every trial uses a new key:
`acme_test_${crypto.randomUUID()}`. Never share a key between trials.

- `baseline`: the starter project, with `@acme/sdk` 2.0.0 in `vendor/`. `withSdkFix` extends it
  with `@acme/sdk` 2.1.0. Its tests make a new key for each test file with
  `test/helpers/acme.ts`, on `ACME_BASE_URL` or the deployed API.
- `acmeCli`: `acme` installed in `node_modules`. `pnpm evals:artifacts` writes the package to
  `fixtures/cli/vendor/acme-cli/`. `cliEnv` extends it with traits `{ surface: 'cli' }`.
  - Run it as `npx acme`. It is not on the PATH.
  - Give `ACME_BASE_URL` and a new `ACME_API_KEY` in the prompt and in `c.exec(..., { env })`.
    The CLI's default base URL is `http://localhost:8787`. reeval refuses a literal `*_KEY` in an
    environment's `env`.
- `mcpEnv` (traits `{ surface: 'mcp' }`) extends `acmeMcp`: the MCP server `acme`
  (`mcp/acme.mjs`). `pnpm evals:artifacts` writes it to `vendor/acme-mcp.mjs` as one file: the
  `acme-mcp` bundle on the deployed API. Each MCP session makes its own new key, so it starts from the
  seed data. The key is not the prompt's, so grade the reply or `c.observe` values, not the API's
  state.
- An eval with a restricted egress policy allows the API host:
  `{ allow: ['acme-api.invertase.workers.dev'] }`.
- A region writes the API URL and host as literals, not as `ACME_BASE_URL`, so it reads alone
  (rule 11). Code outside regions imports `ACME_BASE_URL`.
- `shared` in `evals/shared.ts`: `{ environment: baseline, tags: ['sdk'] }`, for the SDK evals.

## Definition of done

Run from the repository root. Each step must pass.

1. `pnpm lint` and `pnpm typecheck`.
2. `npx reeval run <name> --dry-run`.
3. `npx reeval run <name> --oracle`: every oracle as expected.
4. `pnpm docs:regions`.
5. `pnpm test`.

## Files an eval agent must not edit

Edit only `evals/<name>.eval.ts` and `evals/<name>/`. Everything else is shared, including:

- `reeval.config.ts`, `reeval.project.config.ts`, `evals/agents.ts`, `evals/acme-api.ts`,
  `evals/environments.ts`, `evals/surfaces.ts`, `evals/shared.ts` and this file
- `evals/fixtures/**` and other evals
- `scripts/**`, `test/**`, `packages/**`, `package.json` and `pnpm-lock.yaml`
- `README.md`, `biome.json` and the `tsconfig` files

When the eval needs a change to a shared file, stop. Report the file, the change and the reason.
Do not make the change.
