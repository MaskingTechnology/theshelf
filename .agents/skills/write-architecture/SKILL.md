---
name: write-architecture
description: Write or update the high-level architecture document of a concern of The Shelf (`packages/<concern>/ARCHITECTURE.md`, covering its core and drivers), in a fixed format with mermaid diagrams for context, structure, model, flows and patterns. Use when asked to write, create, update or refresh the architecture document of a package, concern or driver.
---

# Writing an architecture document

An architecture document explains **how a concern is built and why**, at a level above the code: who uses it, how it is structured, which model it works on, how data flows through it, which patterns it relies on and which decisions shaped it. It is written for developers and agents that are about to change the concern.

There is one document per concern, next to its `AGENTS.md`. It covers the core and all its drivers, since neither can be understood without the other. If the request names a single core or driver, write or update the document of its concern.

| Document | Holds |
| --- | --- |
| Root `AGENTS.md` | What applies to every concern: the core + drivers pattern, facades, tests, commands |
| Concern `AGENTS.md` | Specific behaviour, driver differences, gotchas and rules |
| Package `README.md` | Public API and configuration, for users of the package |
| `ARCHITECTURE.md` | Explanation and visualization: context, structure, model, flows, patterns, design decisions |

Link to the other documents instead of copying them. Overlap is fine where a fact is needed to explain a design.

## Ground rules

- **Describe what is, not what should be.** Every statement must be true for the current code. Check it in the source before writing it. Leave out planned work, wishes and review findings.
- **Only what is specific.** Every core has a facade that logs, delegates and rethrows. The root `AGENTS.md` explains that once. Document what this concern adds to the shared pattern or does differently.
- **Established patterns only.** A one-off is not a pattern, and an inconsistency or known defect is not a design decision. The concern's `AGENTS.md` lists both deliberate choices and known defects, so do not present a gotcha as a decision without a reason for it.
- **No references to work lists.** Do not mention `REVIEW_RESULTS.md`, finding IDs (`ARC-03`), issue numbers or branches.
- **Names from the code.** Use the exact class, method, folder and error names, in text and diagrams.
- **High level.** Explain responsibilities, relations and flows. Do not list every method, file or error; pick what a reader needs to understand the design.
- **Ask, don't guess.** See [When to ask](#when-to-ask).
- **Only write the document.** Do not change source, tests or configuration. The only other file you may change is the concern's `AGENTS.md`, to add the link (step 6). Do not commit unless the user asks for it.

## When to ask

Ask the user before writing when:

- the role of a pattern, dependency or library cannot be derived from the code;
- the reason behind a structure or decision is not clear from the code, its comments, the `AGENTS.md` files or the git history;
- the code is inconsistent, for example between drivers, and it is unclear which variant is intended;
- the code disagrees with the `AGENTS.md`, a `README.md` or an existing `ARCHITECTURE.md`;
- a component looks unused, duplicated or misplaced, and the `AGENTS.md` does not mention it.

Collect the questions while mapping the concern and ask them together, before writing. Each question names the files involved and what you found. Do not invent a reason to fill the **Design decisions** section.

## Workflow

### 1. Prepare

1. If the request does not make clear which concern it is about, ask. Handle one concern per run.
2. Read the root [AGENTS.md](../../../AGENTS.md), [CODING_STANDARDS.md](../../../CODING_STANDARDS.md), the concern's `AGENTS.md`, and the `README.md` and `package.json` of the concern and each of its packages.
3. If the concern already has an `ARCHITECTURE.md`, read it and follow [Updating](#updating). Otherwise, if other concerns have one (`ls packages/*/ARCHITECTURE.md`), read one to match its level of detail. The format in this skill takes precedence.

### 2. Map the concern

Read every file in `src/` of the core and the drivers, and the structure of the `test/` folders. Write down for yourself:

- **the public API**: what each `src/index.ts` exports;
- **the consumers**: mostly applications outside this repository, which use the facade and inject a driver. Find the consumers inside it from the repository root. Check the imports as well as the `package.json` files, because some packages import another without declaring it or by relative path:

  ```bash
  grep -rl --include=package.json --exclude-dir=node_modules '"@theshelf/<concern>"' packages
  grep -rnE --include='*.ts' --exclude-dir=node_modules --exclude-dir=dist "@theshelf/<concern>'|/<concern>/core/" packages
  ```

- **the dependencies**: `@theshelf/*`, Node.js built-ins and third-party packages, and what each is used for;
- **the components**: the facade, the `Driver` interface, the drivers and their helper classes, and the direction of the dependencies between them;
- **the model**: the main data structures and their relations;
- **the flows**: the main use cases from the facade through a driver to the result, lifecycles and state machines;
- **the division of work**: what the facade does for every driver, and what each driver does itself;
- **the patterns**: recurring solutions that are specific to this concern;
- **the decisions**: choices with a visible trade-off, and their reason.

Then ask the open questions (see [When to ask](#when-to-ask)).

### 3. Write the document

Write `packages/<concern>/ARCHITECTURE.md` in the [document format](#document-format).

### 4. Check the diagrams

Check every mermaid block against the [diagram rules](#diagram-rules). Every node must exist in the code, or be a clearly named concept such as `Application` or `Redis server`.

### 5. Verify the content

Go through the document statement by statement and check each one against the code: names, folders, defaults, ordering, which class calls what, and which error is thrown where. Fix or remove anything you cannot confirm. Check that the relative links resolve.

### 6. Link from `AGENTS.md`

Make sure the introduction of the concern's `AGENTS.md` points to the document, for example:

```markdown
Specifics of the caching concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.
```

Add or adjust only this sentence. If you found something in the `AGENTS.md` that is no longer true, report it instead of fixing it.

### 7. Report

Tell the user that the document was written or updated, which optional sections were left out, which assumptions you made, what you could not verify (such as behaviour of a real service), which questions are still open, and which problems you noticed in the code or the other documents.

## Document format

Use these sections in this order. Leave out the sections marked *optional* when they do not apply; the others are always present. Use the headings as given, or the alternative listed with the section.

````markdown
# <Concern> architecture

How the <concern> concern is built and why. Behaviour, driver differences and rules are in [AGENTS.md](./AGENTS.md), the shared core + drivers pattern is in the root [AGENTS.md](../../AGENTS.md).

## Purpose

## Context

## Structure

## Model

## Flows

## Key patterns

## Testing approach

## Design decisions
````

Write the concern in the title as in the title of its `AGENTS.md` (`Caching`, `HTTP`).

### Purpose

2 to 4 bullets: what the concern does, what it returns or produces, and what it deliberately leaves to the application or the driver.

### Context

- A `flowchart LR` with three groups: the consumers (`Application`, and packages in this repository that use it), the concern itself (its facade and drivers), and what it depends on (`@theshelf/*` packages, client libraries and the external services behind them).
- Label edges when the relation is not a plain call (`injects`, `connects`, `logs to`).
- Bullets for what each consumer uses, and for notable dependencies or their absence.
- For a connectable facade, say that `ConnectionManager` can manage it. The facade satisfies `Connectable` structurally, so there is no import between them.

### Structure

- A `flowchart TB` with one `subgraph` per package (`core`, `drivers/<name>`), showing the facade, the `Driver` interface, the drivers and any helper classes. Draw a driver implementing the interface as a dotted edge labelled `implements`.
- A table `| Component | Location | Responsibility |`, with locations relative to the concern (`core/src/CacheStore.ts`). Use one row for all errors.
- Bullets for the division of work between the facade and the drivers, and for what a package exports besides the standard facade, interface, types, errors and drivers.

Concerns without driver packages have a simpler picture: use one `subgraph` per folder for `logging` and `http`, whose drivers are all in the core, and for `connection`, which is a single package without drivers.

### Model

*Optional*: leave it out when the concern only passes on plain values, as `files` does.

- A `classDiagram` of the main types and their relations (`*--` composition, `o--` aggregation, `<|--` inheritance, `-->` association). Show the fields that explain the model, not all of them.
- Bullets for the rules of the model: identity, invariants, defaults, and concepts that are easily confused.

### Flows

Alternative heading: `## Lifecycle`, when the concern is mainly about state, as `connection` is.

- One `###` sub-section per main flow, named after the use case with the entry point in backticks, for example ``### Login (`IdentityProvider`)``.
- Leave out flows that only follow the shared facade shape (log, delegate, rethrow). When every operation does, describe the one flow that shows best what the concern adds.
- The diagram depends on the flow: `sequenceDiagram` for interactions over time, `flowchart TD` for decisions, `stateDiagram-v2` for lifecycles and state machines.
- When drivers handle a flow in fundamentally different ways, show the real driver and describe the memory driver in a bullet.
- Bullets for what the diagram does not show: ordering, concurrency, preconditions and failure behaviour.

### Key patterns

- One `###` sub-section per pattern that is specific to the concern, named after the pattern, with the class in backticks when it lives in one place. Add a diagram only when it helps.
- Do not describe the facade, driver injection or scoped logging again. Mention them only where this concern deviates.
- Always include `### Error handling`: which errors the facade throws and which the drivers throw, which errors of the client library pass through unchanged, and which are swallowed or only logged.

### Testing approach

*Optional*: include it only when the test set-up differs from the one in the root `AGENTS.md`, such as a mock driver, a fake server, or tests that live in a driver package. Explain what the tests prove and what they cannot prove.

### Design decisions

- Bullets in the form `- **Decision**: reason and consequence.`
- Only decisions with a visible trade-off or alternative. Each has a reason from the code, its comments, an `AGENTS.md`, the git history or the user. If the reason is unknown, ask.
- Leave out decisions that apply to every concern, such as using drivers at all.
- If there are none, write `No decisions beyond the shared core + drivers pattern.`

## Diagram rules

- **Every diagram earns its place.** It shows structure, relations or flow that bullets cannot. Apart from Context and Structure, a section may do without one.
- **Short aliases, readable labels**: `CS[CacheStore]`, `CS --> D`. Use `<br/>` for a second line.
- **Quote labels** that contain special characters (`/`, `(`, `)`, `:`, `@`, `.`, `'`): `RD["RedisDriver<br/>drivers/redis"]`.
- **Escape** `<` and `>` in flowchart labels as `&lt;` and `&gt;`. In a `classDiagram`, use `~` for generics (`CacheItem~T~`).
- **No private members** in a `classDiagram`. Mermaid reads the `#` of `#name` as protected.
- **Shapes with meaning**: `[(name)]` for data stores and external services, `[[name]]` for types and interfaces, `{question?}` for decisions.
- **Edges**: solid for calls and dependencies, dotted (`-.->`) for `implements`, `throws` and type-only relations.
- **Consistent names**: the same component has the same alias and label in every diagram. Name drivers as they are exported (`RedisDriver`, not `Redis`).
- **One concern per diagram**: split a diagram rather than crossing many edges.

## Writing style

- Bullets and tables over prose, one idea per bullet, at most two lines each. Lead with a **bold** term and a colon where that helps scanning.
- Code identifiers, file names, folders and values in backticks.
- Present tense, active voice, plain English. No filler or marketing language.
- Links to other documents are relative.
- Keep it as short as the concern allows: about 80 to 150 lines for a small one such as `caching`, up to about 250 for a large one such as `database`. Do not pad it.

## Updating

When `ARCHITECTURE.md` already exists:

1. Bring the sections and headings in line with the [document format](#document-format). Do not drop content that is still true.
2. Map the concern again (step 2 of the workflow) and compare it with the document:
   - **Changed**: update the text and the diagrams.
   - **Added**: add new drivers, consumers, components, flows and patterns in the right section.
   - **Removed**: remove what no longer exists, without "previously ..." notes.
   - **Unclear**: when the code no longer follows a documented decision, ask whether the decision changed before rewriting it.
3. Verify the whole document again (step 5), not only the parts you changed.
4. Report what changed per section.
