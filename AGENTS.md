# AGENTS.md

**The Shelf** is a monorepo of configurable TypeScript packages for common backend concerns, published under the `@theshelf/*` scope.

This file covers what applies to every package. Before changing a package, also read:

- `packages/<concern>/AGENTS.md`: behaviour, driver differences and gotchas of that concern.
- `packages/<concern>/ARCHITECTURE.md`, if it exists: how the concern is built and why.
- The package's `README.md`: its public API and configuration.

## Concerns

| Concern | Purpose | Drivers in the core | Driver packages |
|---|---|---|---|
| [`authentication`](packages/authentication/AGENTS.md) | Identity provider login/session flow | none | `openid` |
| [`caching`](packages/caching/AGENTS.md) | Key/value caching with TTL | memory | `redis` |
| [`connection`](packages/connection/AGENTS.md) | Monitors and restores connections of connectable facades | n/a | n/a |
| [`database`](packages/database/AGENTS.md) | Plain CRUD storage, no relational querying | memory | `mongodb` |
| [`events`](packages/events/AGENTS.md) | Publish/subscribe event broker | memory | `kafka` |
| [`files`](packages/files/AGENTS.md) | File storage | memory | `s3` |
| [`http`](packages/http/AGENTS.md) | Outgoing HTTP requests | fetch, memory | none |
| [`logging`](packages/logging/AGENTS.md) | Application logging | console, memory, void | none |
| [`notification`](packages/notification/AGENTS.md) | Push notifications | memory | `webpush` |
| [`validation`](packages/validation/AGENTS.md) | Data validation | none | `zod` |

## Core + drivers

Every concern except `connection` (a single package) follows this pattern:

- **Core** (`packages/<concern>/core`, published as `@theshelf/<concern>`): the `Driver` interface in `src/definitions/interfaces.ts`, the error classes, and a facade (the default export) that delegates to an injected driver.
- **Driver** (`packages/<concern>/drivers/<name>`, published as `@theshelf/<concern>-driver-<name>`): implements that interface for one technology.

```ts
const driver = new RedisDriver({ url });
const cacheStore = new CacheStore(driver, logger); // the logger is optional
```

- Changing a `Driver` interface is a breaking change. Update every driver of the concern in the same change.
- A driver class is named after its technology and exported with a `Driver` suffix (`Redis` as `RedisDriver`).
- Each core has one base error that its other errors extend. Drivers throw the core's errors for the operations of the `Driver` interface. They only define their own for configuration specific to the driver, extending the core's base error.
- Packages depend on each other through peer dependencies only: cores on `@theshelf/logging`, drivers on their core. A driver's client library is a regular dependency.

## Facades

- Every operation has the same shape: log at debug level, delegate inside a `try`, log the error, rethrow it. `CODING_STANDARDS.md` has an example. The exception is `Logger`, which never rethrows a driver failure.
- The optional logger is scoped with `logger?.for(<facade name>).for(driver.name)`.
- Log identifiers (key, path, topic, record type), never payloads, credentials or other user data.
- All facades except `Http`, `Logger` and `Validator` are connectable. Their `connect`/`disconnect` do nothing when already in the target state, and their operations throw the core's `NotConnected` without a connection.

## Tests

- Tests (Vitest) live in the core and run against its memory driver. Exceptions: the validation tests live in the Zod driver, `connection` and the `authentication` core use a mock (`test/mocks/`), and the `http` tests also run the fetch driver, with a stubbed global `fetch`.
- The `openid` driver is tested against a fake identity provider. Other driver packages have no tests. Say so when you change one, since nothing has run against the real service.
- Memory drivers are for testing and differ from the real drivers; the concern's `AGENTS.md` lists how. Do not let a test imply a guarantee that a real driver does not give.
- `test/fixtures/` holds the facade instance, the `SEEDS` that reset state before each test, and all test data. Add new test data there rather than inlining it.

## Commands

Run from the root for all packages, or add `-w <path>` (for example `-w packages/caching/core`) for one.

| Command | What it does |
|---|---|
| `npm run build` | Compile `src/` to `dist/` |
| `npm run review` | Build and lint, plus the tests in most packages that have them. This is what CI runs |
| `npm run test` | Tests. Needed next to `review`, which skips them for the `caching` core |
| `npm run test-coverage -w <path>` | Coverage, for one package that has tests |

Packages resolve each other through `dist/`, so rebuild a package before building or testing what depends on it. A root build does this in the right order.

## Code conventions

Read [CODING_STANDARDS.md](CODING_STANDARDS.md) before writing or reviewing code. It covers files, naming, types, control flow, errors and tests. ESLint checks only a small part of it.

## Packages and versions

- A new package goes in the `workspaces` of the root `package.json`, which is also the build order: `logging` first, cores before drivers. Give it a `README.md` and a `tsconfig.json` extending the root one.
- All packages share one version, bumped together at release. Leave versions alone in other changes.
- Node.js >= 22.9 is required. CI runs on 22, 24 and 26.

## Before finishing a change

1. Run `npm run review` and `npm run test` for the affected packages.
2. Update the documentation that the change touches:
   - Package `README.md`: public API or configuration.
   - Concern `AGENTS.md`: behaviour, driver differences or gotchas, including removing a gotcha you fixed.
   - Concern `ARCHITECTURE.md`, if it exists: structure, model, flows or design decisions.
   - Root `AGENTS.md` and `README.md`, and the concern's `README.md`: packages added, removed or renamed.
