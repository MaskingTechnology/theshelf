---
name: write-agents
description: Write, update or trim an `AGENTS.md` of The Shelf, either the root one (rules for every package) or a concern's `packages/<concern>/AGENTS.md` (behaviour, driver differences and gotchas), in a fixed format, based on the current code and documentation only. Use when asked to write, create, update, refresh, trim or shorten an `AGENTS.md`, or to document the agent instructions of a package.
---

# Writing an AGENTS.md

An `AGENTS.md` tells an agent what it cannot see by reading one file or running one command: the rule that is not enforced, the behaviour that surprises, the reason a change breaks something elsewhere. Every line is loaded whenever an agent works in that area, so every line must change what the agent does.

There are two kinds, each with its own format:

| File | Holds | Format |
| --- | --- | --- |
| Root `AGENTS.md` | What applies to every package: the core + drivers pattern, facades, tests, commands, conventions, release rules, the finishing checklist | [Root format](#root-format) |
| `packages/<concern>/AGENTS.md` | What is specific to one concern, its core and all its drivers: behaviour, driver differences, gotchas, security rules, test quirks | [Concern format](#concern-format) |

There is one `AGENTS.md` per concern, covering the core and every driver. A request that names a core or driver package means the file of its concern. Never create an `AGENTS.md` inside `core/` or `drivers/<name>/`.

Other documents own their own facts. Point to them instead of repeating them:

- `README.md` of a package: public API and configuration.
- `ARCHITECTURE.md` of a concern: structure, model, flows and design decisions.
- `CODING_STANDARDS.md`: how code is written.
- `package.json`: scripts, dependencies, workspaces and build order.

## Ground rules

- **Current state only.** Base every statement on the code, configuration and documentation as they are now. Do not read git history, issues, branches or `REVIEW_RESULTS.md`, and do not mention them.
- **Describe what is.** No plans, wishes, "previously ..." notes or changelog lines. When the code contradicts the document, write what the code does and report the contradiction.
- **Every line earns its place.** Keep a line only if it passes the [line test](#line-test). Trimming is the default outcome of an update, not an extra.
- **Same meaning, fewer words.** When trimming, keep every fact and rule that passes the line test. Drop words, not meaning.
- **Single source of truth.** A fact lives in one file. The root holds what is shared; a concern file holds only what that concern adds or does differently.
- **Names from the code.** Exact class, method, file, folder, error and option names, in backticks.
- **Only write the document.** Do not change code, tests or configuration. When writing the root file, you may fix a concern file that repeats a root rule; otherwise report problems in other files. Do not commit unless the user asks.

## Line test

A line stays when all of these hold:

1. **True**: confirmed in the current code or configuration.
2. **Not a lookup**: an agent would not learn it by reading the one file or `package.json` it is about to change. Unwritten conventions, surprising behaviour, cross-package effects and reasons pass; a list of methods or exports fails.
3. **Changes behaviour**: without it, an agent would do something wrong or slower. A rule the agent follows by default, or a general TypeScript or Node.js fact, fails.
4. **In its home**: not already stated in the root `AGENTS.md`, a `README.md`, `ARCHITECTURE.md` or `CODING_STANDARDS.md`. When it is, remove it here, or replace it with a pointer when the agent must know to look there.

## Workflow

### 1. Prepare

1. Determine the file from the request: root, or the concern's. If it is unclear, ask. Handle one file per run.
2. Read the root `AGENTS.md`, [CODING_STANDARDS.md](../../../CODING_STANDARDS.md) and the existing file, if there is one.
3. For a concern, also read its `README.md`, its `ARCHITECTURE.md` if it exists, and the `README.md` and `package.json` of the core and each driver.

### 2. Map the code

- **Root**: read the root `package.json` (scripts, workspaces), `tsconfig.json`, the CI workflow in `.github/workflows/`, and list `packages/*`. For each concern, check which drivers live in the core and which are driver packages, and how its tests are set up. Check every shared rule against at least two concerns.
- **Concern**: read every file in `src/` of the core and the drivers, and the `test/` folders, including `fixtures/` and `mocks/`. Note what deviates from the shared pattern in the root file, how the drivers differ from each other, what would surprise a caller or a maintainer, which data must not be logged, and what the tests rely on.

Collect questions while mapping. Ask the user before writing when the intent of a behaviour cannot be derived from the code, for example when drivers differ and it is unclear whether that is deliberate.

### 3. Write

Write the file in its format. When updating, sort each existing line:

- **Keep**: true and passes the line test. Shorten it if it can say the same in fewer words.
- **Fix**: no longer true. Rewrite it to match the code.
- **Move**: belongs in another section of the format.
- **Remove**: fails the line test, or describes something that no longer exists.

Then add what the mapping found that the file lacks and that passes the line test.

### 4. Verify

Go through the result line by line: check each statement against the code, each name against the source, each command against `package.json`, and each relative link against the file system. Fix or remove what you cannot confirm.

### 5. Report

Tell the user the line count before and after, what was removed and why (grouped by reason), what was added or corrected, the contradictions between code and documentation you found, and the open questions.

## Root format

````markdown
# AGENTS.md

**The Shelf** is <one sentence: what the monorepo is and its npm scope>.

<one sentence: this file covers every package>. Before changing a package, also read:

- `packages/<concern>/AGENTS.md`: <what it holds>.
- `packages/<concern>/ARCHITECTURE.md`, if it exists: <what it holds>.
- The package's `README.md`: <what it holds>.

## Concerns

## Core + drivers

## Facades

## Tests

## Commands

## Code conventions

## Packages and versions

## Before finishing a change
````

- **Concerns**: a table `| Concern | Purpose | Drivers in the core | Driver packages |`, one row per folder in `packages/`, alphabetical, the concern name linked to its `AGENTS.md`. Write `none` or `n/a` rather than leaving a cell empty.
- **Core + drivers**: the package layout and names, where the `Driver` interface and errors live, a short wiring example, and the rules for changing an interface, naming drivers, errors and dependencies between packages. Name the concerns that deviate.
- **Facades**: the shape every operation follows, logger scoping, what may be logged, and the connectable contract. Name the facades that are not connectable.
- **Tests**: framework, where tests live and which driver or mock they run against, which packages are tested how, the limits of memory drivers, and the fixtures layout.
- **Commands**: a table `| Command | What it does |` for the root scripts an agent needs, how to scope one to a package, and the build order rule. Mention a script's caveat (such as which packages `review` does not test), not its definition.
- **Code conventions**: one pointer to `CODING_STANDARDS.md` and what the linter does not cover.
- **Packages and versions**: adding a package, versioning, supported Node.js versions.
- **Before finishing a change**: a numbered checklist of commands to run and which documents to update for which kind of change.

The root file holds no behaviour of a single concern. Keep it under about 100 lines.

## Concern format

````markdown
# <Concern>

Specifics of the <concern> concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

<optional: one paragraph on how the layout deviates from core + drivers>

## <Shared contract>

## Core (`core/src`)

## Driver differences

## <Name> driver (`drivers/<name>/src`)

## Gotchas

## Security rules

## Tests
````

Write the concern in the title as a proper name (`Caching`, `HTTP`, `Web Push`). When `ARCHITECTURE.md` exists, end the introduction with `Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.`

Sections are present only when they have content that passes the line test, in this order:

- **Layout paragraph**: only when the concern deviates from core + drivers, such as drivers that live in the core or a single package without a split.
- **Shared contract** *(optional, any title)*: a type or class that other packages depend on, such as `Logger` or `Connectable`, with who depends on it and what a change breaks.
- **Core**: behaviour of the facade and core utilities that a driver or caller must know: what drivers receive and may rely on, what the facade checks, what is exported for drivers, what is exported but unused, and what the facade logs.
- **Driver differences**: a table with one column per driver, the memory driver first, and one row per behaviour that differs, when the concern has two or more drivers of the same interface. Put each difference here and only here.
- **Driver sections**: one per driver with behaviour that is not a difference from another driver, memory driver first, named after the driver and its folder (`## Memory driver` or `## Fetch driver` for drivers in the core). Use `## Drivers` instead when the remarks are short and apply to several drivers.
- **Gotchas**: surprising behaviour that belongs to no single section above. Put a gotcha about one component in that component's section.
- **Security rules**: data that must never be logged or exposed, checks that must stay in place, and options that are unsafe outside development.
- **Tests**: how the concern's tests deviate from the root `Tests` section (a mock instead of a memory driver, a fake server), what they cannot prove, and what makes them fragile (real timers, exact log messages, seed order).

A concern file is usually 20 to 45 lines. A longer one is a sign that it repeats the root file, the `README.md` or the code.

## Writing style

- Bullets, one fact or rule per bullet, at most two lines. A table only for comparisons.
- Lead with the subject (`CacheStore.set validates ...`), present tense, plain English.
- State the rule positively (`Log keys only`) and add the consequence when it is not obvious (`..., so a query for the raw string does not match`).
- **Bold** only for the one word that makes a line surprising (`**Never expires**`, `**swallowed**`).
- Code identifiers, file names, folders and values in backticks. Links are relative.
