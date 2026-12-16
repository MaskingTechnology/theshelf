---
name: review-package
description: Review a whole concern of The Shelf as it is now (`packages/<concern>`, its core and drivers), not a diff, and write the findings to `packages/<concern>/REVIEW_RESULTS.md`. Use when asked to review, audit or assess a package, concern or driver (for example "review the caching package"), or to re-review one. For the changes on a branch, use review-code instead.
---

# Reviewing a package

Review **everything** in one concern: the core and all its drivers. The result is a work list, `packages/<concern>/REVIEW_RESULTS.md`, that a developer or agent can work through one finding at a time. To review only the changes on a branch, use the [review-code](../review-code/SKILL.md) skill. To resolve the findings afterwards, use the [fix-findings](../fix-findings/SKILL.md) skill.

If the request names a single core or driver, report findings for that package only. Still read the rest of the concern, since drivers are judged against the core and each other.

| Area | ID prefix | Question |
| --- | --- | --- |
| Bugs | `BUG` | Does the code give wrong results, crash, hang or leak in normal use or edge cases? |
| Security | `SEC` | Can outside input escape, bypass or abuse something, or can secrets leak? |
| Architecture | `ARC` | Does it fit the core + drivers pattern: interface, facade, dependencies, public API? |
| Coding standards | `STD` | Does it follow `CODING_STANDARDS.md`? |
| Tests | `TST` | Is the behaviour covered, and do the tests prove it? |
| Documentation | `DOC` | Do the READMEs and `AGENTS.md` match the code? |
| Improvements | `IMP` | What would make it simpler, faster, more robust or easier to use, without being a bug? |

## Ground rules

- **Change only the report.** Source, tests and configuration stay as they are. Temporary verification specs are allowed, and deleted again (see [Verifying findings](#verifying-findings)).
- **The report is temporary.** Git ignores `REVIEW_RESULTS.md`, and it only lives as long as the review. Never commit it, and never refer to it or its finding IDs from code, tests, documentation or commit messages. What has to last goes to `AGENTS.md` (see [Closing the review](#closing-the-review)).
- **Evidence over opinion.** Every finding has a location with line numbers and was checked in the code.
- **Concrete scenarios.** Describe the input or state and the wrong outcome ("`set('a', 1, 1500)` expires after 2 s in Redis"), not a vague risk.
- **One problem per finding.** When the same mistake repeats, write one finding that lists the locations.
- **Root cause and symptoms.** When one design choice causes several bugs, write one `ARC` finding for the cause and one `BUG` finding per symptom that refers to it.
- **Documented is not the same as right.** The concern's `AGENTS.md` describes deliberate choices as well as known defects. Skip a deliberate choice, unless it causes a real problem. Report a known defect like any other, with removing it from `AGENTS.md` under **Done when**. When you cannot tell which it is, report it with **Needs decision**.
- **No noise.** Leave out what ESLint checks, personal taste, and theoretical issues without a realistic scenario.
- **Stay in scope.** Problems in other concerns or shared configuration go in the `Out of scope` section.

## Workflow

### 1. Prepare

1. Read the root [AGENTS.md](../../../AGENTS.md), [CODING_STANDARDS.md](../../../CODING_STANDARDS.md), the concern's `AGENTS.md`, and the `README.md` and `package.json` of the concern and each of its packages.
2. If `REVIEW_RESULTS.md` already exists, read it and follow [Re-reviewing](#re-reviewing).
3. Run `npm run build` from the root, since packages resolve each other through `dist/`.
4. Record the baseline of each package with `npm run build`, `npm run lint`, `npm run test` and `npm run test-coverage` (`-w <path>`, the last two only when the package has the script). A failing step is itself a finding.
5. Decide the **main use case**: what applications use this concern for. Severity depends on it.

### 2. Map the concern

Read **every** file in `src/` and `test/` in full, and note:

- the public API: what each `src/index.ts` exports, including types;
- the facade's operations, and how each driver implements them;
- everything with a lifecycle or state: clients, timers, listeners, maps;
- every place where outside input enters: operation arguments, configuration, responses and messages from the external service.

Then compare the drivers operation by operation, for the same input: missing or repeated items, `undefined`, errors thrown, and the state after `connect`, `disconnect` and a lost connection.

For a driver, read the types or source of its client library in `node_modules` where the behaviour depends on it, rather than relying on memory.

### 3. Review each area

Work through every item for every package of the concern.

#### Bugs

- [ ] Edge cases of every operation: empty, `undefined`, missing optional configuration, duplicates, zero, negative, very large input
- [ ] Async: missing `await`, floating promises, races between concurrent calls
- [ ] Errors: swallowed, the wrong class, or the original cause lost
- [ ] Lifecycle: `connect`/`disconnect` repeated, concurrent or out of order; state after a failed `connect`; reconnect after a lost connection; clients, timers and listeners that are never closed
- [ ] Shared mutable state: internal collections or stored values returned by reference, input that is mutated
- [ ] Driver differences that break the contract of the facade or its README

#### Security

- [ ] No outside input ends up unescaped in generated code, regular expressions or queries
- [ ] No secrets, tokens or user data in logs, including through logged errors
- [ ] No hard-coded credentials or insecure defaults
- [ ] No denial of service: catastrophic regular expressions, or collections that grow without limit

#### Architecture

- [ ] The `Driver` interface is free of details of one technology, and every driver implements all of it
- [ ] The facade follows the shared shape (root `AGENTS.md`, Facades), and behaviour that should be the same for all drivers is in the facade
- [ ] Errors extend the core's base error, and drivers throw the core's errors
- [ ] `package.json` declares every imported package in the right place (peer or regular dependency), and nothing unused
- [ ] No imports that reach into another package by relative path
- [ ] `src/index.ts` exports everything a consumer or driver needs, and no dead code such as errors that are never thrown. Exports are public API, so removing one gets **Needs decision**
- [ ] Connectable facades satisfy the `Connectable` interface of `packages/connection`

#### Coding standards

- [ ] Every rule in `CODING_STANDARDS.md` that ESLint does not check
- [ ] Consistency with the other concerns where the standards have no rule. Name the concern you compared with
- [ ] `any`, `as` assertions without a check, and `eslint-disable` comments without a good reason
- [ ] Commented-out code and leftover debugging

#### Tests

- [ ] Every operation of the facade is covered, with success, edge and error cases. List what is missing
- [ ] Every error class that the core throws is asserted
- [ ] Assertions can fail, and check the behaviour instead of the fixture or a library
- [ ] Tests are independent of their order, and of state left behind by another test
- [ ] Test data is in `fixtures/`
- [ ] Tests do not rely on memory driver behaviour that the real drivers do not share

#### Documentation

- [ ] Package `README.md`: operations, types, configuration and defaults match the code, and the examples compile
- [ ] Concern `AGENTS.md`: every statement is still true, and every surprising driver difference is listed
- [ ] Concern `README.md`: lists all packages

#### Improvements

Only with a clear benefit, which the finding names:

- [ ] Simplification: duplicated logic, needless abstractions
- [ ] Performance: repeated work in operations that are called often
- [ ] Robustness: clearer errors, failing early on invalid configuration
- [ ] Usability: confusing names, missing options that consumers have to work around

### 4. Verify findings

Try to prove every `BUG` and `SEC` finding, as described in [Verifying findings](#verifying-findings).

### 5. Write the report

Write `packages/<concern>/REVIEW_RESULTS.md` in the [Report format](#report-format). Then:

1. Check that the summary and the findings list the same IDs. From `packages/<concern>`, this prints nothing when they match:

   ```bash
   diff <(grep -oE '^\| \[[A-Z]+-[0-9]+\]' REVIEW_RESULTS.md | grep -oE '[A-Z]+-[0-9]+' | sort) <(grep -oE '^### [A-Z]+-[0-9]+' REVIEW_RESULTS.md | cut -c5- | sort)
   ```

2. Open the locations of the `BUG`, `SEC` and `ARC` findings once more, and check that the line numbers point at the code described.
3. Check that the temporary specs are gone and that `git status` shows no changes of yours. The report itself does not show up there.

Finish by telling the user where the report is, the number of findings per severity, and the most important ones in two or three lines. Also mention every **Critical** or **High** item under `Out of scope`.

## Verifying findings

| Verification | Meaning |
| --- | --- |
| `Verified` | Reproduced: a throwaway spec or command showed the wrong behaviour |
| `Confirmed` | Not run, but the code path, including the client library, was traced completely and the outcome is certain |
| `Suspected` | Likely, but depends on something you could not check, such as a real service. Say what would confirm it |
| `—` | Not applicable: a plain fact about the code, such as a missing test |

To reproduce a bug:

1. Write a temporary spec `test/__review__<topic>.spec.ts` in the package, importing from `../src/index.js`. Most drivers have no `test/` folder; create it.
2. Assert the **correct** behaviour, so a failing test proves the bug and shows the actual value.
3. Run it from the package folder: `npx vitest run test/__review__<topic>.spec.ts`.
4. Put the input and actual output in the finding's **Evidence**. Delete the spec, and the `test/` folder if you created it.

Real services (Redis, MongoDB, Kafka, S3, an IDP, a push service) are usually not available. Test a driver's own logic with a stub for its client library, and mark what depends on the service itself `Confirmed` or `Suspected`.

## Severity

| Severity | Use for |
| --- | --- |
| **Critical** | Security vulnerability, data loss, broken build, or the main use case failing for most input |
| **High** | Wrong results or crashes in normal use |
| **Medium** | Wrong results in edge cases, silent failures, unhandled rejections, undocumented driver differences, structural problems |
| **Low** | Conventions, clarity, documentation, minor performance, missing tests for behaviour that works |

Add **Needs decision** when a fix changes public behaviour or the public API, or when there are several valid fixes. The maintainer decides before anyone implements it.

## Report format

Use these sections in this order, and write `No findings.` under an empty one. Replace the `<...>` placeholders and keep all other text.

````markdown
# Review results: `<concern>`

| | |
| --- | --- |
| Date | <YYYY-MM-DD> |
| Branch | `<branch>` |
| Commit | `<short hash>`<, with uncommitted changes> |
| Reviewer | <agent and model, or person> |
| Packages | <the reviewed packages, for example `core`, `drivers/redis`> |

## How to use this document

- Pick findings one at a time, in the order of the summary, unless a finding depends on another.
- Confirm the intended behaviour with the maintainer before starting on a **Needs decision** finding.
- Follow the root [AGENTS.md](../../AGENTS.md), [CODING_STANDARDS.md](../../CODING_STANDARDS.md) and this concern's [AGENTS.md](./AGENTS.md), including the steps before finishing a change.
- When done, tick the finding here and in the summary, and fill in its **Resolution** (for example the commit, or "won't fix: reason").
- This document is temporary and not in git. Do not refer to it or its finding IDs from code, tests, documentation or commit messages.
- When all findings are ticked, make sure that every important **Decision** and "won't fix" reason is in [AGENTS.md](./AGENTS.md), written so that it makes sense without this document.

**Verification:** Verified = reproduced · Confirmed = fully traced, not run · Suspected = likely, the finding says what would confirm it · — = not applicable.

## Baseline

| Package | Build | Lint | Tests | Coverage (statements / branches) |
| --- | --- | --- | --- | --- |
| `<core>` | <passes / fails> | <clean / n problems> | <n passing, n failing, or "none"> | <n% / n%, or "—"> |

**Main use case:** <what applications use this concern for>

<One or two sentences on the overall state: strongest and weakest points.>

## Summary

| ID | Package | Severity | Verification | Title | Decision | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [BUG-01](#bug-01) | `<package>` | <severity> | <verification> | <title> | <Needs decision, or empty> | [ ] |

**Totals:** <n> Critical · <n> High · <n> Medium · <n> Low

## Bugs

### BUG-01

- [ ] **<Title>** (**<severity>**, <verification><, **Needs decision**>)

**Location:** `<package>/src/<path>.ts:<line>`<, more locations>

**Problem:** <What is wrong: the input or state, and the wrong outcome.>

**Evidence:** <Test output, or the code path that was traced.>

**Suggested fix:** <How to fix it. With Needs decision, the options and your recommendation.>

**Decision:** <Only once the maintainer has decided: what they chose.>

**Depends on:** <IDs to do first.>

**Done when:** <Verifiable criteria, including the test to add or change.>

**Resolution:**

---

## Security

## Architecture

## Coding standards

## Tests

## Documentation

## Improvements

## Out of scope

<One bullet per problem elsewhere, most severe first: "**<severity>**: `<path from the repository root>:<line>`, <one-line description>". Or "None.">

## Not reviewed

<What was not checked and why, for example "Not run against a real Redis server". Or "Nothing.">
````

- Number IDs per area, most severe first, and never reuse one. The heading holds only the ID, so links survive a change of title.
- Sort the summary by severity, then in the order of the areas above.
- Locations are relative to `packages/<concern>`, for example `core/src/CacheStore.ts:12`.
- **Evidence** may be left out of `STD`, `TST`, `DOC` and `IMP` findings, and **Depends on** when there is nothing to depend on.
- Leave **Decision** out of new findings. It is added when the maintainer decides on a **Needs decision** finding, and takes precedence over **Suggested fix**.
- A missing test for a reported bug belongs in that bug's **Done when**, not in a `TST` finding.

## Re-reviewing

When `REVIEW_RESULTS.md` already exists, keep every finding and its ID:

- Fixed in the code: tick it, and fill in an empty **Resolution** with `fixed (found during re-review on <date>)`.
- Not fixed: untick it if needed, unless its **Resolution** is `won't fix`, and update its location.
- No longer applicable: tick it, with **Resolution** `obsolete: <reason>`.
- Decided: keep its **Decision** as written, and do not report a settled choice again as a new finding, including findings resolved as `won't fix`.

Add new findings with the next free number in their area. Then update the header, baseline, summary and totals.

## Closing the review

The review ends when every finding is ticked. Before that, the decisions exist only in the report, so move the important ones to the concern's `AGENTS.md`, or to the root `AGENTS.md` when they apply to every concern. This is the one step that changes more than the report, so do it only when the user asks to close the review, or as part of resolving the findings.

1. Go through every **Decision** and every `won't fix` resolution. Keep those that someone needs to know later: a deliberate choice that looks like a mistake, a limitation that was accepted, or an alternative that was rejected for a reason that is not obvious.
2. Leave out what the code, tests or a `README.md` already make clear.
3. Write each as a fact about the current behaviour with its reason, in the section of the package it concerns. Do not mention the review or finding IDs.
4. Check that `AGENTS.md` does not already say it, or still say the opposite.

A later review treats these as deliberate choices, also when the report no longer exists.
