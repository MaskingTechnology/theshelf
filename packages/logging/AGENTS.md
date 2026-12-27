# Logging

Specifics of the logging concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

All drivers live in the core (`core/src/drivers`). Never add a dependency on another `@theshelf/*` package, because they all build against this one.

## The Logger is a shared contract

Every other facade, and `ConnectionManager`, takes an optional `Logger` and calls its level methods with mixed arguments (strings, keys, `Error` objects), without awaiting them.

- Treat the `Logger` class signature as public API of the whole monorepo. Changing it means updating and reviewing all those packages.
- Keep every driver call behind `Logger.log`, which catches rejections and synchronous throws. An uncaught one ends the process of the application.
- Setting an invalid `logLevel` is the one place where logging deliberately throws.

## Core (`core/src`)

- `for(source)` gives the child a **copy** of the log level. Set `logLevel` before passing a logger to facades; later changes do not reach existing children.
- Filtering relies on the numeric order of `LogLevels`. Keep it ascending by severity with `FATAL` as the highest, so that `fatal` is never filtered. `log` skips the filter.
- There is deliberately no helper that looks up a log level by its name. The README shows how, and the setter rejects a failed lookup.
- `interpretValue` must never throw, because that would break the operation around the log line. Read objects only inside its `try`.
- `JSON.stringify` calls `toJSON` before the replacer, so a nested `URL` arrives there as text. The replacer therefore reads the original from the holder (`this[key]`).
- An error inside an object that has its own `toJSON` is logged as the output of that method. This is not handled, because none of the libraries in use has such errors.
- The `origin` of a `URL` that is not `http(s)` is usually `null`, so `redis://host/0` becomes `null/0`. This is accepted.

## Drivers

- Logging drivers have no `name` and no `connect`/`disconnect`, and can throw any error.
- `Console.ts` is the only file allowed to use `console`. Use `ConsoleDriver` elsewhere, as the fallback in `Logger` does.
- A driver that writes entries as lines of text must indent continuation lines and escape control characters itself, as `ConsoleDriver` does. Do not move this to `Logger`, because structured drivers need the original text.

## Security rules

- Log only the `origin` and `pathname` of a `URL` object, at every depth. A URL in a string is logged **in full**.
- Causes are logged on purpose. Code that creates an error must keep secrets, such as header values, out of its message and its `cause`.
- Keep the lost entry out of the message of `LogFailed` and off the console, and `log` behind its private field, so that printing or serializing the error does not expose it.
- `ConsoleDriver` writes the source unchanged. Never pass user input to `for()`.

## Tests

The logger tests share one logger. Its entries are cleared and its level is reset to `DEBUG` before each test, so a test that needs another level sets it itself.
