---
name: implementation
description: Implement a GitHub issue in The Shelf monorepo, from reading the issue to a verified, documented change. Use when asked to implement, fix, build or work on an issue (for example "implement #112", "fix issue 87", or a pasted issue link or text).
---

# Implementing an issue

Follow these steps in order. Read the root [AGENTS.md](../../../AGENTS.md) first; this skill only adds the workflow around it.

Read GitHub (issues, comments, pull requests) only through the GitHub MCP server. It has read access only. Never reach GitHub from the command line (`gh`, `curl`), from scripts, or with web fetches. If the MCP server is not available, stop and ask the user. The repository is `MaskingTechnology/theshelf`.

The user handles everything that writes to GitHub or changes branches: creating issues, branches and pull requests, switching branches, and pushing. Do not do any of these.

## 1. Understand the issue

- Get the issue and its comments from the GitHub MCP server.
- Restate in one or two sentences what the issue asks for and what "done" looks like. If the issue is ambiguous, or leaves a design decision open (public API shape, breaking change, new dependency), ask the user before writing code.
- Note which concerns and packages the issue touches. A change to a core's `Driver` interface affects every driver of that concern.

## 2. Check the branch

- The user creates the branch and switches to it. Check with `git branch --show-current` that the current branch matches the issue (branches are named `<issue-number>-<short-kebab-description>`, for example `110-ai-setup`). If it does not, stop and ask the user to switch.
- Check that the working tree is clean. Do not stash or discard changes you did not make; ask the user.

## 3. Read before changing

For every package you will touch:

- Read the concern's `AGENTS.md` (`packages/<concern>/AGENTS.md`) and the package `README.md`.
- Read the existing source and tests around the change, and follow their shape (facade try/log/rethrow, core error classes, fixture layout).
- Check how the other drivers of the same concern handle the same behaviour, so drivers stay consistent.

## 4. Implement

- Keep the change scoped to the issue. Note unrelated problems you find and report them at the end instead of fixing them.
- Follow the code conventions in the root `AGENTS.md`: strict ESM with `.js` import extensions, `import type`, Allman braces, semicolons, no `console`.
- Interface changes: update the core and every driver in the same change.
- Dependencies: cross-package dependencies are peer dependencies. Do not add a runtime dependency without the user's agreement.
- New package: add it to the root `package.json` workspaces (cores before drivers), give it a `README.md`, a `tsconfig.json` extending the root one, and the same version as the other packages.
- Do not bump versions. All packages are bumped together at release.

## 5. Test

- Add or update tests in the core's `test/` folder for every behaviour change. Put test data in `fixtures/` rather than inlining it.
- For a bug fix, write a test that fails without the fix first, then make it pass.
- Drivers usually have no tests. When changing one, verify by reasoning against the technology's documentation and say in the summary that it was not run against a real service.

## 6. Verify

Run, for each affected package (`-w <path>`), or from the root when the change spans many:

```bash
npm run review
npm run test
```

Both must pass. `review` is what CI runs. If a failure is unrelated to the change, report it rather than working around it.

## 7. Update documentation

- Package `README.md`: update when the public API or configuration changes.
- Concern `AGENTS.md`: update when the structure, behaviour or rules it describes change. Remove lines that describe a bug you fixed as current behaviour.
- Root `AGENTS.md` and `README.md`: update when a package or concern is added, removed or renamed.

## 8. Review

Run the [review-code](../review-code/SKILL.md) skill on the change. Do not run it yourself: hand it to a separate agent (a subagent), so the review runs in a clean context and is not anchored on your own reasoning.

- Give the agent only what it needs to start: the issue number, the current branch, and the instruction to follow `.agents/skills/review-code/SKILL.md`. Do not pass your own explanation of the change or your conclusions.
- When the findings come back, check each against the code. Fix the real ones, and note the ones you reject with the reason.
- After fixing, repeat steps 6 and 7. Run another review if the fixes were substantial.

## 9. Commit

Only commit when the user asks for it. Never push or open a pull request; the user does that.

- Commit messages: `#<issue-number>: <short lowercase summary>`, for example `#110: escape regex for queries`. Prefer several focused commits over one large one.
- When asked for a pull request description, write it following `.github/pull_request_template.md` for the user to paste:
  - `Fixes #<issue-number>`
  - a bullet per change
  - `Bumped version (Y/N): N`

## 10. Report

Finish with a short summary for the user:

- what changed, per package;
- how it was verified, and what was not verified (for example drivers not tested against a real service);
- the review findings, which were fixed, and which were rejected and why;
- breaking changes and anything that belongs in the release notes;
- unrelated problems found along the way.
