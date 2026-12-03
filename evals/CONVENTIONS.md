# Eval conventions

Each eval backs TypeScript snippets in the reeval docs. These rules keep the evals independent, so
one agent can write each eval without touching another's files.

## Layout

- The eval is `evals/<name>.eval.ts`. Its own files go in `evals/<name>/`: `fixtures/`, `hidden/`,
  `oracle/` and `canary/`, as needed. An environment that only this eval uses goes in
  `evals/<name>/environments.ts`.
- `fixtures/`, `hidden/`, `oracle/` and `canary/` hold the files the trial sees, so the root
  typecheck skips them. Keep their real extensions (`.ts`, not `.ts.txt`).
- `checkout-route` stays where it is. Its oracle files are in `evals/fixtures/fake/`.

## Region markers

```ts
// #region <name>
...
// #endregion
```

- A name is kebab-case and unique across the repository. Regions do not nest.
- A region reads on its own: it starts at its imports, so the docs can show it as a whole file.
- `pnpm docs:regions` lists every region, and `pnpm docs:regions --print <name>` prints one.

## Oracles, gate and keys

- Every eval has a `defineOracle` reference that passes every grader, and a canary that fails.
  The canary's `expect: { fail: [...] }` names the grader that must catch it.
- Set the gate in the eval: `gate: allPass()`, unless the eval needs another.
- With no keys, the agent is the neutral fake agent in `evals/agents.ts`. It changes nothing, so
  an eval passes only through its oracles. The sandbox is `fakeSandbox()` and the judge is
  `fakeJudge`. Oracles run on the config's sandbox. Real agents run only with `REEVAL_AGENT`.
- Do not add an agent to an eval or to `evals/agents.ts`. The one exception is `agent-matrix`,
  which pins real agents with `pin: ['agents']` to show a harness comparison. Without keys it is
  checked with `--dry-run` and `--oracle` only.

## Shared environments

Import them from `evals/environments.ts`. Run `pnpm evals:artifacts` first: it writes
`evals/.artifacts/`, which they copy.

- `baseline`: the starter project, with `@acme/sdk` 2.0.0 and `acme-server` in `vendor/`.
  `withSdkFix` extends it with `@acme/sdk` 2.1.0.
- `cliEnv` (traits `{ surface: 'cli' }`): `acme` and `acme-server` installed in `node_modules`.
  - Run them as `npx acme` and `npx acme-server`. They are not on the PATH.
  - Start the server with `c.serve('npx acme-server')`, with no port. Fake-sandbox trials share
    the host's network, so a fixed port collides.
  - Give `ACME_BASE_URL` (`http://127.0.0.1:<port>`) and `ACME_API_KEY` (any `acme_test_` key)
    in the prompt and in `c.exec(..., { env })`. reeval refuses a literal `*_KEY` in an
    environment's `env`.
- `mcpEnv` (traits `{ surface: 'mcp' }`): the MCP server `acme` (`mcp/acme.mjs`). Each MCP
  session starts its own `acme-server` with fresh seed data. The state ends with the session, so
  grade the reply or `c.observe` values, not the server's state.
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

- `reeval.config.ts`, `evals/agents.ts`, `evals/environments.ts`, `evals/surfaces.ts`,
  `evals/shared.ts`, `evals/suites.ts`, `evals/explain.ts` and this file
- `evals/fixtures/**` and other evals
- `scripts/**`, `test/**`, `packages/**`, `package.json` and `pnpm-lock.yaml`
- `README.md`, `biome.json` and the `tsconfig` files

When the eval needs a change to a shared file, stop. Report the file, the change and the reason.
Do not make the change.
