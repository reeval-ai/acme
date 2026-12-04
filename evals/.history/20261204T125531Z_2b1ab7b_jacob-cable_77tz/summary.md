# checkout-skill

0 counted trials. 3m 32s wall time. 9,735k tokens (8,681k cache reads). agent $4.97. acme@2b1ab7b (dirty).

Run `20261204T125531Z_2b1ab7b_jacob-cable_77tz` by jacob-cable, 2026-12-04, reeval 0.0.0-preview-e7b79d3bd22d7ed2aa76d5eaeb09170a0cbdc3b9, 10 trials per cell.

> [!WARNING]
> Integrity: read these before the results.
>
> - The worktree was dirty; an exact rerun needs the saved worktree patch.

`evals/checkout-skill.eval.ts`. A/B. 1 coding harness, 2 environments, 20 trials.

starter-skill against the starter baseline

**starter-skill vs starter: ±0 pts pass rate (100% vs 100%)**

n = 10 vs 10 counted trials. 95% CI -28 pts to +28 pts. The interval spans 0: within noise.

## Cell metrics

Gates: report-only.

| Variant | Pass rate | pass^10 | pass@3 | Steps | Tools | Time | Cost / pass |
| --- | --- | --- | --- | --- | --- | --- | --- |
| starter | 100% (10/10) | 100% | 100% | 10.5 | 14 | 1m 16s | $0.31 |
| starter-skill | 100% (10/10) | 100% | 100% | 9.5 | 12 | 46s | $0.19 |

## Baseline vs. variants

- **starter** (`sha256:b107782fd8dee758e5381a5bc4b5bf9386970f971aed06c7d235a4f71e939c64`): baseline
- **starter-skill** (`sha256:3f37f61fc80962b50e515885c434d48670ce5800420ee009da4dfa1f3d3e844a`): variant: starter-skill

| Environment | Pass rate | Lift | Pass-rate verdict | Tokens | Tool calls | Turns | Cost | Agent time | Files changed | Lines added | Lines removed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| starter | 100% | n/a | Baseline | 519k | 14 | 1 | $0.33 | 1m 04s | 1 | 62 | 9 |
| starter-skill | 100% | ±0 pts | Within noise | 448k (-14%) | 12 (-14%) | 1 (±0%) | $0.21 (-35%) | 36s (-43%) | 1 (±0%) | 50.5 (-19%) | 9 (±0%) |

## Effort by coding harness

| Coding harness | Environment | Pass rate | Tokens | Tool calls | Turns | Cost | Agent time | Files changed | Lines added | Lines removed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude-code:claude-sonnet-5 | starter | 100% | 519k | 14 | 1 | $0.33 | 1m 04s | 1 | 62 | 9 |
| claude-code:claude-sonnet-5 | starter-skill | 100% | 448k (-14%) | 12 (-14%) | 1 (±0%) | $0.21 (-35%) | 36s (-43%) | 1 (±0%) | 50.5 (-19%) | 9 (±0%) |

## State

| Field | Value |
| --- | --- |
| Executed at | 2b1ab7bdc167 on main, dirty (the commit that adds this record is later) |
| Uncommitted | worktree.patch, 1832 bytes, sha256 bdc3f2cb24d0 |
| Lockfiles | pnpm-lock.yaml a0f6d6b3b919 |
| Images | reeval-sandbox:claude-code-1.0.176-patch.3b2ddb94 · id 7cb9c2f6073c · no registry digest (built locally) · CLI 2.1.290 (Claude Code) |
| Agents | claude-code:claude-sonnet-5 (model claude-sonnet-5, reasoning effort medium, served claude-sonnet-5) |
| Resources | docker 2 vCPU 4.0 GiB: 20 trials · CPU 72.4 s (avg 0.06, peak 0.54 cores) · memory peak 333 MiB |
| Environments | starter b107782fd8de; starter-skill 3f37f61fc809 · skills acme-sdk |
| Judge | anthropic/claude-sonnet-5 · threshold 0.8 · version a296dac3c0c6 |
| Packages | jiti 2.7.0 · @reeval/harness-antigravity 0.1.17 · @reeval/harness-opencode 0.2.16 · @reeval/harness-goose 0.1.17 · @reeval/harness-pi 0.2.10 · @reeval/harness-cursor-sdk 0.1.9 · @ai-sdk/harness-claud… |
| reeval | 0.0.0-preview-e7b79d3bd22d7ed2aa76d5eaeb09170a0cbdc3b9 · node 24.9.0 · typescript evals · darwin/arm64 |
| Runner | local · jacob-cable |
| Artifacts | evidence |
| Record | [20261204T125531Z_2b1ab7b_jacob-cable_77tz.json](../20261204T125531Z_2b1ab7b_jacob-cable_77tz.json) |
| Context | 3 files |

| Path | sha256 |
| --- | --- |
| ~/.claude/skills/.ai-sdk-harness-skills.json | 5ddf48ce4d70 |
| ~/.claude/skills/.ai-sdk-harness-skills.json | 9c01ace0b19a |
| ~/.claude/skills/acme-sdk/SKILL.md | c75ab008b85c |

> **Warning:** Image reeval-sandbox:claude-code-1.0.176-patch.3b2ddb94 isn't pushed, so an exact rerun needs this machine's image (id 7cb9c2f6073c).

## Trial index

| ID | Eval | Agent | Environment / Case | Outcome | What happened | Steps | Tools | Time | Cost | Diff | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-1-213426de"></a>A1 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 12 | 10 | 1m 03s | $0.23 | 1 files, +71 / -7 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/1/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-2-87be383e"></a>A2 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 11 | 14 | 1m 18s | $0.33 | 1 files, +69 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/2/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-3-b171a33c"></a>A3 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 11 | 17 | 1m 34s | $0.36 | 1 files, +71 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/3/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-4-3eb9998a"></a>A4 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 9 | 13 | 1m 14s | $0.3 | 1 files, +58 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/4/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-5-6b0979a4"></a>A5 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 17 | 1m 23s | $0.33 | 1 files, +62 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/5/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-6-2cd1c6ce"></a>A6 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 12 | 16 | 1m 21s | $0.34 | 1 files, +62 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/6/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-7-1dcf870d"></a>A7 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 8 | 12 | 55s | $0.35 | 1 files, +47 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/7/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-8-fd4b9f6e"></a>A8 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 13 | 53s | $0.28 | 1 files, +37 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/8/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-3e6fb267"></a>A9 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 9 | 12 | 50s | $0.22 | 1 files, +59 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/1/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/1/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/1/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-442b57d8"></a>A10 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 7 | 10 | 39s | $0.094 | 1 files, +52 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/2/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/2/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/2/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-c68b5600"></a>A11 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 10 | 14 | 46s | $0.23 | 1 files, +62 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/3/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/3/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/3/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-1c9de9e6"></a>A12 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 7 | 9 | 38s | $0.097 | 1 files, +48 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/4/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/4/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/4/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-db2e2d3a"></a>A13 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 12 | 16 | 1m 01s | $0.27 | 1 files, +53 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/5/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/5/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/5/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-87a43e80"></a>A14 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 9 | 12 | 45s | $0.21 | 1 files, +55 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/6/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/6/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/6/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-f0c477f1"></a>A15 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 7 | 11 | 38s | $0.1 | 1 files, +47 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/7/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/7/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/7/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-440a4bcb"></a>A16 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 11 | 14 | 47s | $0.23 | 1 files, +48 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/8/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/8/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/8/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-9-aa49f3e7"></a>A17 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 10 | 17 | 1m 10s | $0.34 | 1 files, +68 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/9/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-92712dfe"></a>A18 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 10 | 14 | 56s | $0.23 | 1 files, +49 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/9/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/9/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/9/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-docker-10-0b3962cd"></a>A19 | checkout-skill | claude-code (claude-sonnet-5) | starter | pass | n/a | 11 | 14 | 1m 40s | $0.25 | 1 files, +53 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-docker-bea9ea/10/workspace.tar.gz) |
| <a id="trial-checkout-skill-claude-code-claude-sonnet-5-starter-skill-doc-3c23f5e9"></a>A20 | checkout-skill | claude-code (claude-sonnet-5) | starter-skill | pass | n/a | 10 | 11 | 39s | $0.19 | 1 files, +44 / -9 | [diff](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/10/diff.patch), [execs](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/10/execs.jsonl), [workspace](./checkout-skill-8027e1/claude-code-claude-sonnet-5-starter-skill-docker-bfbfd5/10/workspace.tar.gz) |
