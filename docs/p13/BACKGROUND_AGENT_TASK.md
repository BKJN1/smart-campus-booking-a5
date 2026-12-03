# Practice 13, Task #08 — Background-agent task for Issue #2 (hypothetical, not executed)

No background agent was run. This is the bounded task I would hand to an asynchronous coding agent
(Claude Code in a cloud sandbox, Codex cloud or Copilot coding agent) for **Issue #2: add a regression test
for the 121-minute request**. **This document is not an authorization**: any real run needs the human owner to
approve it in the issue or chat for that run only.

## Task prompt (what the agent would receive)
```
Repository: BKJN1/smart-campus-booking-a5, base branch main. Read AGENTS.md first and follow it.
Task: implement GitHub Issue #2 "Add regression test for 121-minute request".
- Work ONLY on a new branch named agent/issue-2-duration-tests. Never touch main.
- Edit ONLY src/lib/booking.test.ts (append tests; do not edit or delete T01-T21).
- Use fictional data only (the existing 'Intro CS' booking 600-660).
- Tests must cover: 0, 120 and 121 minutes; exact 121-minute message; plural for 140; message depends on start.
- Run: npm ci, npm test, npm run lint, npm run typecheck, npm run build. Report real totals; if a check
  fails or you cannot run it, say so - never claim a result you did not see.
- Return: change summary, `git diff`, test log, build result, risk notes, and open a DRAFT pull request that
  links "Closes #2". Stop after 20 minutes or 3 failed attempts and report what blocked you.
```

## Boundaries
| Item | Value |
|---|---|
| Isolation | New branch `agent/issue-2-duration-tests` in a fresh sandbox / `git worktree`; the sandbox is discarded afterwards |
| Allowed files | `src/lib/booking.test.ts` only. Read access to the rest of the repo |
| Forbidden files | `src/lib/booking.ts` and all other `src/**` code, `package.json`, `package-lock.json`, `.github/**`, `AGENTS.md`, `.env*`, any CI or deploy config |
| Allowed commands | `npm ci`, `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run check`, read-only `git status/diff/log`, `git add/commit` and `git push` to the agent branch only |
| Runtime | 20 minutes wall-clock, at most 3 attempts to reach a green `npm run check`; no background processes after finishing |
| Network | npm registry (`registry.npmjs.org`) for `npm ci` and the GitHub API for the draft PR; nothing else |
| Credentials | No secrets in the sandbox environment. A fine-grained token limited to this repository: contents write (agent branch only) and pull requests write. No admin, no workflow, no merge rights |

## Forbidden (hard rules)
- Reading, creating or printing secrets, tokens or `.env*` files.
- Any production access or deployment (Bolt hosting, GitHub Pages, `npm publish`).
- Merging, pushing to `main`, force-pushing, rewriting history, deleting branches.
- Adding, updating or removing dependencies, or running `npm audit fix`.
- Weakening tests (`.skip`, `.only`, loosened assertions) or editing production code to make a test pass.
- Using real personal data; only the fictional booking from the sample data.

## Required output
1. Change summary (files, what each new test checks).
2. Diff (`git diff main...agent/issue-2-duration-tests`); the reviewer checks `git diff --stat` shows one file.
3. Test log with pass/fail totals (expected: the test count grows by the new tests; nothing else changes).
4. Build, lint and typecheck results with exit codes.
5. Risk notes: what was not run, any flaky or time-dependent behavior.
6. A **draft** pull request with a description in the same format as PR #3 (problem, changes, test evidence, risks).

## Human approval
1. The human opens the draft PR, reads the whole diff and confirms only `src/lib/booking.test.ts` changed.
2. The human re-runs `npm ci && npm run check` locally and compares the totals with the agent's log.
3. The human checks that new tests really fail on the old behavior (stash the source change, run the tests) so they are not vacuous.
4. A reviewer other than the author approves; the human merges. The agent never marks the PR ready, approves or merges.

## Failure and rollback
- **Agent failure, timeout or red checks:** the agent stops and reports the blocker; nothing reaches `main`; the human closes the draft PR and deletes the branch.
- **Wrong or noisy tests after merge:** `git revert -m 1 <merge-commit>` (no history rewrite), re-run `npm run check`, reopen Issue #2 with the failure notes.
- **Suspected leak of a secret:** revoke the token at once, delete the branch and PR, review the sandbox logs.
