---
name: update-doc-snippet
description: Replace one reeval docs snippet with a tested acme region and open a draft PR against reeval's docs-refresh branch. Use when asked to move a docs page onto acme code, to work a row of acme issue #2, or to "update a doc snippet".
---

# Update a docs snippet from acme

Each TypeScript snippet in the reeval docs should come from an acme eval that passes `reeval run --oracle`. Issue reeval-ai/acme#2 lists every page row: the page and line, the acme region or pinned lines, and the prose to change. `evals/CONVENTIONS.md` holds the region rules. Read both first.

## The two hard rules

- **Readers cannot open acme.** acme is private. The docs and the reeval PR never link to acme. The page names acme once, in the page intro, as "an example platform with an API, a CLI and an MCP server" (add "and an SDK" when the page uses it).
- **A block reads alone.** It shows nothing outside the page's point, and it uses no local path, helper or constant that the page does not show. It may import an environment or a grader from another file when the page says in one sentence what it is. If the region breaks this, fix the region in acme first.
- **No oracles in the docs.** `--print` already leaves out lines marked `// #docs-hide`. Do not add them back.

## Steps

1. **Pick the row** in issue #2. Print the region: `pnpm docs:regions --print <region>`.
2. **Check the region reads alone.** Common problems:
   - A constant from a local file, such as `ACME_BASE_URL` from `./acme-api.ts`.
   - A helper such as `useSurface(c)`.
   - Pinned lines that use a parent environment defined above them in the same file. Show the whole region instead.
   - Oracles in a whole-eval region without `// #docs-hide` (CONVENTIONS rule 13).
   - Plumbing: vendored package folders, `into`/`defaultIgnores`, per-trial keys, URLs, `traits` that only another eval needs.

   Fix it in acme: move plumbing into `scripts/evals-artifacts.ts` (for example one bundled script in `evals/vendor/`), a file outside the region, or an `.extend()` below the region. Then run, from the acme root: `pnpm lint`, `pnpm typecheck`, `npx reeval run --oracle` (every oracle as expected), `pnpm docs:regions`, `pnpm test`. Commit and push to acme main.
3. **Make a reeval worktree** from `origin/docs-refresh`, on a branch `docs/<topic>-snippet`. Do not work in the main reeval checkout.
4. **Replace the block.**
   - A region has no imports. Add the import lines the block needs from the top of its file, with `'{{ pkg }}'` in place of `'reeval'`.
   - Keep the page's `title` if the file name still fits.
   - The block must equal the region. Check with a `diff` of `--print` output against the page.
5. **Make the whole page match.** Rename the made-up names everywhere on the page, not only in the block: grader calls, `calledTool` names, troubleshooting messages and prose. Use real acme names, for example the MCP tool `checkout`. Leave out test plumbing the page does not teach, such as `weight: 0`.
6. **Check every claim you add** against the reeval source (`packages/reeval/src`). The installed types are the truth, not the docs. If the source does not prove a claim, write a weaker one.
7. **Run the snippet check** from acme: `pnpm docs:snippets <reeval-worktree>/docs`. The page's blocks must pass. Failures on other pages that are already on `docs-refresh` are not yours.
8. **Open a draft PR** to `docs-refresh`: `gh pr create -R reeval-ai/reeval --draft --base docs-refresh`. Keep the body short, in four sections (What's new, Why, Tests, Not in this PR). No acme links, no AI attribution.
9. **Update issue #2.** Set the row's prose cell to "Done in reeval-ai/reeval#N". If acme lines moved, update the pinned links to the new acme commit and check each pinned range still shows the right lines.

## Gotchas

- `docs:snippets` resolves a relative import to an earlier block on the same page whose `title` matches the path, else to the acme file at that path (relative to the block's `title`), else to a stub typed `Environment`. So give each block the `title` of its acme file, or a path whose imports resolve the same way.
- No `// ...` in a block (CONVENTIONS rule 3). Show whole regions or pinned lines.
- Do not invent run output. Take output blocks from a real `reeval run` in acme (`--oracle` or `--dry-run`), or keep the page's old block and say so in the report.
- `gh` resolves the repo from the current directory. From acme, pass `-R reeval-ai/reeval` for the PR.
- An eval with `cases` needs `npx reeval run "<name>*"`: a bare name matches nothing.
- The evals call the hosted acme API. A new `acme_test_<uuid>` key starts from the seed data, so never share a key between trials.

## Out of scope

- reeval's docs tooling and any reeval file other than the page.
- Other pages and other rows: one page per PR.
- Making acme public.
