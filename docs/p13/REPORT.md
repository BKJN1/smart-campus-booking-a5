# Practice 13 report: team workflow, issues, PR and review (Smart Campus)

## 0. Identification
- AI tool: **Claude Code** (Claude desktop app, Code tab). Main session model: **claude-sonnet-5-5**. Sub-agent reviewers: Claude Code `Explore` agents (read-only, no edit tools); their exact model id is not reported by the tool. Version: `claude --version` on this machine reports **2.1.332** (checked 2026-12-03); the version embedded in the desktop app is not shown by the app, so it is not verified.
- Class slot: Thursday, 14:00-17:00. Date of this work: 2026-12-03.
- Repository: https://github.com/BKJN1/smart-campus-booking-a5 (public).

## 1. Group and roles (honest disclosure)
| Member | Role / contribution | Links |
|---|---|---|
| Argin Bekezhan (@BKJN1) | Owner and author: chose the task, wrote the acceptance criteria, owns issues #1, #2, #4, decided on every finding, authorized the merge | Issues #1, #2, #4; PR #3 |
| Claude (AI assistant) | Implemented the change under Argin's direction; its read-only sub-agents played the **reviewer** role | review comments on PR #3 |

**Deviation:** the practice asks for a team of 2-5 and a *human* teammate as reviewer. **No second human was available**, so the review was done by AI sub-agents. GitHub shows "No reviews" (own PRs cannot be approved from the same account; the decision is in comments), and the merge was done by Claude on Argin's explicit instruction (an exception to AGENTS.md section 7). This is not a peer review and should not be read as one.

## 2. Task 1: repository and baseline
- Repo `BKJN1/smart-campus-booking-a5` already existed from Assignment 5 (README with setup/test commands, `.gitignore`). Checked with `git check-ignore -v`: `.env`, `.env.*`, `node_modules`, `dist` are ignored.
- **Baseline commit: `de31345`** (tag `p13-baseline`), existing before any Practice 13 change.
- Final reviewed code: **`03d215d`** (tag `p13-final`, merge commit of PR #3).

## 3. Task 2: issues
| # | Title | Owner | Labels | Acceptance criteria (short) |
|---|---|---|---|---|
| 1 | Improve feedback for invalid duration > 120 minutes | @BKJN1 | enhancement, ux-feedback, practice-13 | message names duration, limit, excess, 120-minute end; decisions and other messages unchanged; bookings unchanged; screenshots |
| 2 | Add regression test for 121-minute request | @BKJN1 | tests, practice-13 | exact 121 wording, plural, 0/120/121 boundaries; new tests fail on baseline; T01-T21 untouched |
| 4 | Add Practice 13 report and final evidence | @BKJN1 | documentation, practice-13 | this report + final evidence, docs only |

Issues are linked ("Related: #2", "Closes #1/#2" in the PR). No board: the GitHub token has no `project` scope, so status is shown by the issue list (`gh-1-issues-list.png`).
AC mapping: practice AC1-AC6 vs this repo's AC1-AC5 (duration = AC2 in both); AC6 "understandable feedback" is the point of #1.

## 4. Task 3: branch and implementation
Branch `fix/duration-feedback` (never pushed to `main` directly). Commits: `6030216` fix (#1) -> `6c276c2` test (#2) -> `756e2df` evidence -> `769ea18` fix+tests after review -> `86eb9c3` docs/evidence after review. Product diff vs baseline: `src/lib/booking.ts` (one return statement) and `src/lib/booking.test.ts` (+T22-T28); no change to `package.json`, the lockfile or the sample data.
Message for 121 minutes, start 660: `Booking duration is 121 minutes; the maximum is 120 minutes. Shorten it by 1 minute (a 120-minute booking from this start ends at 13:00).` Old: `Booking duration cannot exceed 120 minutes.`

## 5. Task 4: tests (expected vs observed)
Commands: `npm run check` (lint, typecheck, `vitest run`, build); `npx vite-node docs/p13/tools/p13-matrix.ts`.
| Check | Baseline `de31345` | Final `03d215d` |
|---|---|---|
| `npm run check` | exit 0 | exit 0 |
| Tests | 34 passed (34) | 41 passed (41) |
| New tests on old code | - | T22, T23, T26, T27, T28 fail (T24, T25 pass: they pin existing behavior) |
| Differential sweep vs baseline | - | 525,642 combinations, 0 decision differences, 0 reason differences outside the >120 rule |

Matrix (output of the script on `main` after the merge; `now` = 555, fictional booking Intro CS 600-660):

| # | case | start-end | expected | observed | reason (observed) | result |
| 1 | duration 0 | 660-660 | unavailable | unavailable | Start time must be earlier than end time. | PASS |
| 2 | duration 120 (boundary) | 660-780 | available | available | Room is available for the selected interval. | PASS |
| 3 | duration 121 (issue #1) | 660-781 | unavailable | unavailable | Booking duration is 121 minutes; the maximum is 120 minutes. Shorten it by 1 minute (a 120-minute booking from this start ends at 13:00). | PASS |
| 4 | duration 140 (plural) | 660-800 | unavailable | unavailable | Booking duration is 140 minutes; the maximum is 120 minutes. Shorten it by 20 minutes (a 120-minute booking from this start ends at 13:00). | PASS |
| 5 | overlap, partial | 630-690 | unavailable | unavailable | Overlaps existing booking "Intro CS" (10:00–11:00). | PASS |
| 6 | overlap, candidate inside booking | 615-645 | unavailable | unavailable | Overlaps existing booking "Intro CS" (10:00–11:00). | PASS |
| 7 | blocked room, no conflict | 660-720 | unavailable | unavailable | This room is currently blocked and cannot be booked. | PASS |
| 8 | adjacent after (starts at 11:00) | 660-720 | available | available | Room is available for the selected interval. | PASS |
| 9 | adjacent before (ends at 10:00) | 570-600 | available | available | Room is available for the selected interval. | PASS |
| 10 | 121 min AND blocked (precedence, unchanged) | 660-781 | unavailable | unavailable | Booking duration is 121 minutes; the maximum is 120 minutes. Shorten it by 1 minute (a 120-minute booking from this start ends at 13:00). | PASS |
| 11 | 570-691: duration hint only (570-690 would overlap) | 570-691 | unavailable | unavailable | Booking duration is 121 minutes; the maximum is 120 minutes. Shorten it by 1 minute (a 120-minute booking from this start ends at 11:30). | PASS |
| 12 | bookings unchanged after 121- and 120-minute checks | - | unchanged | unchanged | [{"id":"b1","start":600,"end":660,"label":"Intro CS"}] | PASS |

Not executed: mobile viewport, browsers other than Chrome, CI (none exists).

## 6. Tasks 5-7: pull request and reviews
PR #3 (merged 2026-12-03T09:50:42Z, merge commit `03d215d`): description with problem, files, test evidence, risks, before/after screenshots. Review request to a teammate: **not possible** (no teammate).
- **Review 1 (peer-style, AI):** 6 inline comments, decision approve-with-comments. Author response in the PR. Changes made: hint reworded (reproduced misleading case 570 -> 691), weak assertions strengthened, T27/T28 added, evidence script moved out of `scripts/`, sweep widened. Declined: `MAX_DURATION` constant. Re-review of the updated branch: **APPROVE**.
- **Review 2 (AI, security / performance / tests, read-only):** 11 findings, each checked by the author; classification table is in the PR conversation. Result: 10 confirmed (of which 4 are "no finding" confirmations), 1 unverified timing. One claim from Review 1 is classified **unsupported** (`node_modules/.p13` "not covered by .gitignore": it is ignored by `.gitignore:9`).
Nothing was accepted from an AI without checking it against code or a command.

## 7. Task 8: background-agent task
Hypothetical, no agent was run: `docs/p13/BACKGROUND_AGENT_TASK.md` (branch `agent/issue-2-duration-tests`, one allowed file, allowed commands, 20-minute limit, no secrets / production / deploy / main merge, outputs: diff, test log, draft PR, human approval and rollback).

## 8. Task 9: gate checklist and merge
| Gate | Status |
|---|---|
| Issue clear and linked to the PR | yes |
| Diff focused, no secrets or unrelated changes | yes (product diff: 2 files) |
| Required tests pass, evidence visible | yes (`09-premerge-check-86eb9c3.txt`, `12-main-check.txt`) |
| Reviewer questions answered | yes |
| **Human reviewer (a peer) approved** | **no: AI reviewer only; merge authorized by the author** |

The practice rule "if any gate fails, document NO MERGE" applies to the last gate. The author chose to proceed; the exception is recorded in PR #3.
Final status: merged; issues #1 and #2 closed. The first `npm ci` on `main` failed with EPERM because a dev server was still running (`12a-main-check-FIRST-ATTEMPT-failed-EPERM.txt`); after stopping it the check passed (`12-main-check.txt`).

## 9. Evidence matrix
| Issue | Branch | Commit(s) | PR | Reviewer | Test result |
|---|---|---|---|---|---|
| #1 message | `fix/duration-feedback` | `6030216`, `769ea18` | #3 (merged) | AI reviewer, approve | 41/41, matrix 12/12 |
| #2 regression test | `fix/duration-feedback` | `6c276c2`, `769ea18` | #3 (merged) | AI reviewer, approve | T22-T28: 5 fail on old code, all pass on new |
| #4 report | `docs/p13-report` | see PR #5 | #5 | none (docs only) | no `src/` change |

Screenshots: `docs/p13/screenshots/gh-*.png` (issues, PR conversation, commits), `before-*.png`, `after-*.png`.

## 10. Reflection: what collaboration prevented or improved
Writing the issue first fixed the acceptance criteria before any code, so "do not change decisions" became a measurable check (0 differences over 525,642 cases). The reviewer comments changed the result in three real ways: the "end time" hint could point at an end that still overlaps (reproduced with 570-691), three assertions were too weak to catch a regression, and my evidence script did not belong in the product diff. Branch + PR kept `main` untouched until the checks were green. Limits: the reviewers are AI agents of the same model family as the author, so shared blind spots are possible, and there was no independent human check. A real teammate review is the next improvement.
