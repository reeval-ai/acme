# checkout-route

8 of 10 counted trials passed. 1m 59s wall time. 5,369k tokens (4,891k cache reads). agent $2.50. acme@a4d6b58 (dirty).

Run `20261204T124554Z_a4d6b58_jacob-cable_8e0p` by jacob-cable, 2026-12-04, reeval 0.0.0-preview-e7b79d3bd22d7ed2aa76d5eaeb09170a0cbdc3b9, 10 trials per cell.

> [!WARNING]
> Integrity: read these before the results.
>
> - The worktree was dirty; an exact rerun needs the saved worktree patch.

`evals/checkout-route.eval.ts`. Task. 1 coding harness, 10 trials.

**80% (8/10)** (gate: allPass() failed)

Failed gate. 10 counted trials, 1 coding harness.

## Cell metrics

Gates: allPass() failed.

| Agent | Pass rate | pass^10 | pass@3 | Steps | Tools | Time | Cost / pass |
| --- | --- | --- | --- | --- | --- | --- | --- |
| claude-code:claude-sonnet-5 | 80% (8/10) | 0% | 100% | 9.5 | 14 | 1m 01s | $0.31 |

## Failures and caveats

| Kind | Label | At | Count | Trials |
| --- | --- | --- | --- | --- |
| error | score 0.00 below 1: checkout-contract (required) scored 0.00 | n/a | 2 of 10 | [A7](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/trajectory.jsonl), [A8](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/trajectory.jsonl) |

## State

| Field | Value |
| --- | --- |
| Executed at | a4d6b58b53f7 on main, dirty (the commit that adds this record is later) |
| Uncommitted | worktree.patch, 1832 bytes, sha256 bdc3f2cb24d0 |
| Lockfiles | pnpm-lock.yaml a0f6d6b3b919 |
| Images | reeval-sandbox:claude-code-1.0.176-patch.3b2ddb94 · id 7cb9c2f6073c · no registry digest (built locally) · CLI 2.1.290 (Claude Code) |
| Agents | claude-code:claude-sonnet-5 (model claude-sonnet-5, reasoning effort medium, served claude-sonnet-5) |
| Resources | docker 2 vCPU 4.0 GiB: 10 trials · CPU 43.0 s (avg 0.07, peak 0.56 cores) · memory peak 323 MiB |
| Environments | starter b107782fd8de |
| Judge | anthropic/claude-sonnet-5 · threshold 0.8 · version a296dac3c0c6 |
| Packages | jiti 2.7.0 · @reeval/harness-antigravity 0.1.17 · @reeval/harness-opencode 0.2.16 · @reeval/harness-goose 0.1.17 · @reeval/harness-pi 0.2.10 · @reeval/harness-cursor-sdk 0.1.9 · @ai-sdk/harness-claud… |
| reeval | 0.0.0-preview-e7b79d3bd22d7ed2aa76d5eaeb09170a0cbdc3b9 · node 24.9.0 · typescript evals · darwin/arm64 |
| Runner | local · jacob-cable |
| Artifacts | evidence |
| Record | [20261204T124554Z_a4d6b58_jacob-cable_8e0p.json](../20261204T124554Z_a4d6b58_jacob-cable_8e0p.json) |
| Context | 1 files |

| Path | sha256 |
| --- | --- |
| ~/.claude/skills/.ai-sdk-harness-skills.json | 5ddf48ce4d70 |

> **Warning:** Image reeval-sandbox:claude-code-1.0.176-patch.3b2ddb94 isn't pushed, so an exact rerun needs this machine's image (id 7cb9c2f6073c).

## Trial index

| ID | Eval | Agent | Environment / Case | Outcome | What happened | Steps | Tools | Time | Cost | Diff | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-1-85075def"></a>A1 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 13 | 18 | 1m 24s | $0.3 | 1 files, +66 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-2-d0c5a5d2"></a>A2 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 9 | 13 | 58s | $0.21 | 1 files, +46 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-3-63daf75d"></a>A3 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 9 | 14 | 52s | $0.29 | 1 files, +45 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-4-8d47a360"></a>A4 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 15 | 1m 08s | $0.24 | 1 files, +65 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-5-d0654df8"></a>A5 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 7 | 11 | 58s | $0.2 | 1 files, +63 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-6-4c9b0e31"></a>A6 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 9 | 14 | 1m 18s | $0.24 | 1 files, +74 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-7-a429ed2b"></a>A7 | checkout-route | claude-code (claude-sonnet-5) | starter | fail | checkout-contract scored 0% | 14 | 18 | 1m 36s | $0.33 | 1 files, +66 / -9 | [trajectory](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/trajectory.jsonl), [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-8-0a94e4f3"></a>A8 | checkout-route | claude-code (claude-sonnet-5) | starter | fail | checkout-contract scored 0% | 8 | 13 | 1m 01s | $0.22 | 1 files, +64 / -9 | [trajectory](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/trajectory.jsonl), [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-9-fde1965c"></a>A9 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 12 | 1m 05s | $0.24 | 1 files, +71 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/workspace.tar.gz) |
| <a id="trial-checkout-route-claude-code-claude-sonnet-5-starter-docker-10-ae065a95"></a>A10 | checkout-route | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 15 | 55s | $0.23 | 1 files, +51 / -9 | [diff](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/diff.patch), [execs](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/execs.jsonl), [workspace](./checkout-route-b631ca/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/workspace.tar.gz) |
