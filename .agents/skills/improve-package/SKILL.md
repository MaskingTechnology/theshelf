---
name: improve-package
description: Review a whole concern of The Shelf and then fix what the review finds, by chaining the review-package and fix-findings skills. Use when asked for both in one go (for example "review and fix the caching package", "improve authentication"). For only a review use review-package, and for an existing report use fix-findings.
---

# Improving a package

Chain two skills for one concern:

1. [review-package](../review-package/SKILL.md) writes the findings to `packages/<concern>/REVIEW_RESULTS.md`.
2. [fix-findings](../fix-findings/SKILL.md) resolves them and closes the review.

The report is the only thing passed from one to the other. This skill only adds the steps between them. The skills themselves decide how to review and fix, so follow them as written.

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

If there are no open findings, skip the fixing and continue with **Close the review** in fix-findings.

## 4. Fix

Follow fix-findings yourself, from start to finish, for the chosen findings. Do not hand it to a sub agent: it needs the user for decisions, and starts its own agents.

Its **Finish** step is also the final report of this skill. Do not start another review afterwards; suggest one if the fixes were substantial.
