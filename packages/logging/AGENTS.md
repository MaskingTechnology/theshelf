# AGENTS.md

Guidance for agents working in the **logging** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to logging.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/logging` | `Logger` facade (default export), `Driver` interface, `Log` type, `LogLevels`, `LogError`, console/memory/void drivers |

The core has no dependencies at all and is the first workspace in the root `package.json`, because other packages build against it.

There are no separate driver packages; all drivers live in the core. The core has tests, which run against the in-memory driver.

## The Logger is a shared contract

Almost every other package imports `type Logger from '@theshelf/logging'`: the cores of authentication, caching, database, events, files, http, notification and validation, plus `connection`. Each facade takes an optional `Logger` as its last constructor argument, stores `logger?.for(ClassName)`, and calls `debug`, `info`, `warn` and `error` with mixed arguments (strings, keys, `Error` objects). None of them `await` the returned promise.

So treat the `Logger` class signature (constructor, `for`, the level methods, variadic `unknown[]` arguments, `Promise<void>` return) as public API for the whole monorepo. Changing it means updating and reviewing all of those packages. Since logging calls are fire-and-forget, a driver whose `log` rejects causes unhandled rejections in the callers.

## Core (`core/src`)

- `Logger.ts`
  - `source` defaults to `'Unknown'`. `for(source)` returns a new `Logger` on the same driver with source `` `${parent}.${source}` `` (so typically `Unknown.CacheStore`) and a **copy** of the current log level. Changing the parent's level afterwards does not affect existing children, so set `logLevel` before passing the logger to facades.
  - Default level is `DEBUG`. Filtering happens in `Logger`, not in drivers: a message is dropped when `logLevel` is higher than its level. `fatal` is never filtered. `log(log)` bypasses filtering and goes straight to the driver.
  - Messages are interpreted and joined with a space: strings as-is, `null`/`undefined`/functions as their names, arrays recursively (space-joined, not JSON), `Error` as `stack ?? message`, other objects via `JSON.stringify`. `JSON.stringify` throws on circular structures or nested `BigInt`, and turns an `Error` nested inside an object into `{}`.
  - The timestamp is an ISO string created in `Logger`, not by the driver.
- `definitions/constants.ts`: `LogLevels` is a numeric `as const` object (`DEBUG` 0 to `FATAL` 4); `LogLevel` is the union of its values. Filtering relies on the numeric order, so keep it ascending by severity.
- `definitions/interfaces.ts`: `Driver` has a single `log(log: Log): Promise<void>`. Drivers have no `connect`/`disconnect`, so logging is not a connectable package.
- `definitions/types.ts`: `Log` is `{ timestamp, level, source, message }`, all already formatted. Drivers store or print it; they do not format values.
- `utils/levelToString.ts`: maps a level number back to its key name (`'UNKNOWN'` fallback), used by the console driver.
- `errors/LogError.ts`: exported base error, currently not thrown anywhere.

## Drivers

- `drivers/Console.ts` (`ConsoleDriver`): prints `[timestamp][LEVEL][source] message` using `console.debug`/`info`/`warn`, and `console.error` for both `ERROR` and `FATAL`. It is the only file allowed to use `console` (rule disabled at the top).
- `drivers/Memory.ts` (`MemoryDriver`): keeps `Log` objects in an array exposed by the `logs` getter (the live array, not a copy). `clear()` is an extra, non-interface operation used by the tests.
- `drivers/Void.ts` (`VoidDriver`): discards everything.

## Tests (`core/test`)

- `fixtures/logger.fixture.ts` creates one module-level `Logger` with a `MemoryDriver`; the spec clears the driver before each test. Tests set `logger.logLevel` themselves, so level state carries over between tests.
- `fixtures/values.fixtures.ts` holds input values and their expected messages. Add new cases there rather than inlining them.

## Working here

```bash
npm run review -w packages/logging/core
npm run test -w packages/logging/core
```

When the API changes, update `core/README.md`, and check the other packages that use `Logger`. The concern-level `README.md` lists the packages.
