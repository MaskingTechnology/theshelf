---
name: review-code
description: Review the changes on the current branch of The Shelf monorepo against its issue, conventions and documentation, and report findings without changing code. Use when asked to review code, a branch or an implementation (for example "review the changes for #112"), and as the review step of the implementation skill.
---

# Reviewing code

Review the changes on the current branch and report findings. Do not change any files; the implementer applies the fixes.

Read the root [AGENTS.md](../../../AGENTS.md) first. Read GitHub only through the GitHub MCP server, which is read-only. Never reach GitHub from the command line (`gh`, `curl`), from scripts, or with web fetches. The repository is `MaskingTechnology/theshelf`.

Review with a fresh eye. If you were handed the implementer's explanation or conclusions, judge the code on its own and do not take their claims as verified.

## 1. Collect the change

- Find the issue number from the request or the branch name (`<issue-number>-<description>`), and read the issue and its comments through the MCP server. This is the yardstick for the review.
- Get the full change, committed and uncommitted, against the point where the branch left `main`:

  ```bash
  git diff $(git merge-base main HEAD)
  git status --porcelain
  ```

  Read untracked files listed by `git status` as well; they are not in the diff.
- For every changed package, read the concern's `AGENTS.md` and the package `README.md`, and read enough of the surrounding code to understand each change in context. Do not review the diff in isolation.

## 2. Check

Work through each area. Only report what you can point to in the code.

### Scope and completeness

- Does the change do what the issue asks, all of it, and nothing unrelated?
- Are open questions from the issue resolved, or flagged?

### Correctness

- Logic errors, unhandled edge cases (empty input, missing fields, `undefined`), wrong error types, unhandled promise rejections, resource leaks (clients, timers, listeners not closed).
- Connection state: `connect`/`disconnect` repeated, called in the wrong order, or a reconnect after a lost connection.
- The facade's behaviour (state checks, validation, logging) stays consistent across its operations.

### Core and driver consistency

- A change to a core's `Driver` interface is applied to every driver of that concern.
- Drivers behave the same for the same input, or the differences are deliberate and documented in the concern's `AGENTS.md`.
- Drivers throw the core's error classes, not their own.
- Tests written against the in-memory driver do not imply guarantees the real drivers do not give.

### Security

- No user input ends up in generated code, unescaped regular expressions or queries.
- Logs carry no secrets, tokens or user values (for example, caching logs keys and never values).

### Conventions

- New and changed code follows [CODING_STANDARDS.md](../../../CODING_STANDARDS.md). Leave out what ESLint already reports.
- Cross-package dependencies are peer dependencies. Any new runtime dependency is justified.
- A new package is in the root `package.json` workspaces (cores before drivers), with a `README.md` and a `tsconfig.json` extending the root one.
- No version bumps.

### Tests

- Every behaviour change in a core has tests, with test data in `fixtures/`.
- A bug fix has a test that would fail without the fix.
- The tests check the behaviour, not just that the code runs.

### Documentation

- The package `README.md` matches the public API and configuration after the change.
- The concern's `AGENTS.md` matches the new structure and behaviour, and no longer describes a fixed bug as current behaviour.
- The root `AGENTS.md` and `README.md` are updated when a package or concern was added, removed or renamed.

## 3. Verify

Run for each affected package (`-w <path>`), or from the root when the change spans many:

```bash
npm run review
npm run test
```

Report any failure as a finding, with the relevant output.

## 4. Report

Before reporting a finding, check it again against the code: re-read the lines and their context, and drop anything you cannot back up. A short list of real problems beats a long list of guesses.

Report the findings ranked by severity:

- **Blocking:** a bug, security issue, failing check, or missing part of the issue.
- **Should fix:** missing tests or documentation, convention breaks, driver inconsistencies.
- **Nit:** small style or clarity points.

For each finding give:

- the file and line (`path:line`);
- what is wrong;
- a concrete scenario showing the effect (input or state, and the wrong result);
- a suggested fix, when it is not obvious.

End with a one-line verdict: ready, ready after the listed fixes, or needs rework. If there are no findings, say so, and say what you checked.
