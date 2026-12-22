---
name: improve-package
description: Review a whole concern of The Shelf, fix what the review finds one finding at a time with the user's approval after each, and then write or update its architecture document and `AGENTS.md`, by chaining the review-package, fix-findings, write-architecture and write-agents skills. Use when asked for a review and fixes in one go (for example "review and fix the caching package", "improve authentication"). For only a review use review-package, for an existing report use fix-findings, for only the architecture document use write-architecture, and for only the `AGENTS.md` use write-agents.
---

# Improving a package

Chain four skills for one concern:

1. [review-package](../review-package/SKILL.md) writes the findings to `packages/<concern>/REVIEW_RESULTS.md`.
2. [fix-findings](../fix-findings/SKILL.md) resolves them one at a time, stops for the user's approval after each, and closes the review.
3. [write-architecture](../write-architecture/SKILL.md) writes or updates `packages/<concern>/ARCHITECTURE.md`, so that it describes the code after the fixes.
4. [write-agents](../write-agents/SKILL.md) updates `packages/<concern>/AGENTS.md` to the code after the fixes, and trims what the architecture document now holds.

The report is the only thing passed from the review to the fixes. The architecture document and `AGENTS.md` are based on the code, not on the report. This skill only adds the steps between them. The skills themselves decide how to review, fix and document, so follow them as written.

## 1. Check the starting point

Do this first, so that a long review does not end in a blocked fix.

1. If the request does not name a concern, ask which one. Handle one concern per run.
2. Do the branch and working tree checks from **Prepare** in fix-findings.
3. If the report already exists with open findings, ask the user whether to re-review first or to continue with those findings. To continue, skip to step 3.

## 2. Review

Hand the review to a new general-purpose sub agent, so that it has a clean context and its details stay out of yours. It works in the current checkout, without a worktree. Wait for it to finish. Use this prompt, and add only a limit that the user gave, such as a single driver:

```text
Review the <concern> concern of this repository. Follow .agents/skills/review-package/SKILL.md completely. Work in the current checkout: do not create a worktree or branch, and do not start other agents. Change only the report, and do not fix anything. Your final reply is the summary that the skill asks for.
```

Then check that the report exists and that `git status --porcelain` shows nothing. If not, stop and tell the user.

## 3. Choose the findings

Give the user the summary of the review, including the **Critical** and **High** items under `Out of scope`. Ask which open findings to fix: all, from a certain severity, or specific ones. Wait for the answer, unless the request already settled this (for example "fix everything from Medium up").

This only selects findings. Leave the decisions of **Needs decision** findings to fix-findings, which asks for each one when it is that finding's turn.

If there are no open findings, skip the fixing and continue with **Close the review** in fix-findings.

## 4. Fix

Follow fix-findings yourself, from start to finish, for the chosen findings. Do not hand it to a sub agent: it needs the user for decisions and approvals, and starts its own agents.

Its stops apply here in full: end your turn after every finding, and continue only when the user approves. The choice in step 3 does not replace those approvals.

Keep the outcome of its **Finish** step for the final report, instead of sending it to the user now.

If fix-findings stopped on a finding that it could not resolve, or the user stopped before all chosen findings were handled, stop here as well and give the user that outcome. Do not document code that is half fixed. Running this skill again continues with the open findings.

## 5. Document the architecture

Follow write-architecture yourself, from start to finish, for the same concern. Do not hand it to a sub agent: it asks the user when the code does not explain a design.

- Base the document on the code as it is now, after the fixes. The review report and its finding IDs stay out of it, as write-architecture already requires.
- Report the problems it notices in the code in the final report. Do not fix them now; a later run of this skill picks them up. Pass the problems it notices in the concern's `AGENTS.md` on to step 6.
- Starting this skill is the user's permission to commit the documentation of steps 5 and 6 locally. Commit the architecture document and the link in the concern's `AGENTS.md` together, as one commit, for example `#110: documented caching architecture`. Leave the commit out if the user does not want commits.

## 6. Update AGENTS.md

Follow write-agents yourself, from start to finish, for the concern's `AGENTS.md`. Do not hand it to a sub agent: it asks the user when the intent of a behaviour is unclear.

- Run it after the architecture document, so that its line test can move structure, model and flows out of `AGENTS.md` into `ARCHITECTURE.md`. Keep the link to `ARCHITECTURE.md` that step 5 added.
- Resolve the problems in `AGENTS.md` that write-architecture reported.
- Keep the decisions that fix-findings added when closing the review, unless `ARCHITECTURE.md` now states them; then remove them from `AGENTS.md`.
- Leave the root `AGENTS.md` alone. If the fixes changed a shared rule, report it, so the user can run write-agents for the root.
- Commit the result as one commit, for example `#110: updated caching agent instructions`, under the same permission as step 5. Make no commit when nothing changed.

## 7. Finish

Give the user one final report: the outcome of fix-findings' **Finish** step, followed by the reports of write-architecture and write-agents. Do not start another review afterwards; suggest one if the fixes were substantial.
