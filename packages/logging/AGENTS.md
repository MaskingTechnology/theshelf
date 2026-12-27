# Logging

Specifics of the logging concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

All drivers live in the core (`core/src/drivers`). The core has no dependencies, and comes first in the root `workspaces` because the other packages build against it.

## The Logger is a shared contract

Every other facade, and `ConnectionManager`, takes an optional `Logger` and calls its level methods with mixed arguments (strings, keys, `Error` objects), without awaiting them.

- Treat the `Logger` class signature as public API of the whole monorepo. Changing it means updating and reviewing all those packages.
- `Logger.log` catches every driver failure, a rejection as well as a synchronous throw, so logging never breaks the callers. Keep all driver calls behind it. Setting an invalid log level is the one place where logging deliberately throws.

## Logger (`core/src/Logger.ts`)

- The `logLevel` setter throws `InvalidLogLevel` for a value that is not in `LogLevels`, such as the `undefined` of a failed lookup by name. Without it every level would be logged, including debug in production. It is a configuration mistake that has to show at startup.
- There is no helper that looks up a log level by its name. The README shows how, and the setter rejects a failed lookup.
- `for(source)` returns a new `Logger` with a nested source (`Unknown.CacheStore.Memory`) and a **copy** of the current log level. Set `logLevel` before passing a logger to facades; later changes do not reach existing children.
- Filtering happens in `Logger`, not in drivers, and relies on the numeric order of `LogLevels`. Keep it ascending by severity. `fatal` and `log` are never filtered.
- A driver failure goes to the optional error handler (third constructor parameter, shared with child loggers), as a `LogFailed` with the original error as `cause` and the lost entry as `log`. Without a handler, or when it fails, the console driver writes the original error at error level, without the lost entry because of the data it may contain. If that fails too, it is ignored. There is no throttling.
- Drivers receive a `Log` with everything already formatted, including the timestamp.
- Arrays are space-joined, not JSON. Other objects go through `JSON.stringify`, with a `Map` as an array of entries and a `Set` as an array of values.
- An `Error` becomes its stack, followed by its `cause` (`Caused by: ...`) and the `errors` of an `AggregateError` (`Inner error: ...`), recursively. An error inside another object becomes a JSON string with the same content.
- Causes are logged on purpose, because they show why something failed. Code that creates an error must therefore keep secrets, such as header values, out of its message and its `cause`.
- An error inside an object that has its own `toJSON` is logged as the output of that method. This is not handled, because none of the libraries in use has such errors.
- A `URL` object becomes its `origin` and `pathname`, at every depth, because its credentials, query string and fragment can put secrets in the log files. `JSON.stringify` converts a nested `URL` to text before calling the replacer, so the replacer reads the original from the holder (`this[key]`). A URL in a string is not changed.
- The `origin` of a `URL` that is not `http(s)` is usually `null`, so `redis://host/0` becomes `null/0`. This is accepted.
- Formatting (`core/src/utils/interpretValue.ts`) must never throw, because that would break the operation around the log line. A circular reference becomes `[Circular]`, a nested `BigInt` a string, and an object that cannot be serialized `[Unserializable]`.
- `LogError` is the base error of the core, so that an application can use one generic handler and recognize every logging error by its type. It has no `log`, because not every error has a lost entry.
- `LogFailed` is what the error handler receives. `Logger` creates it; it is never thrown to the caller. The lost entry is in a private field behind the `log` getter, and never in the message, so that it does not show up when the error is printed or serialized.

## Drivers

- Logging drivers have no `name` and no `connect`/`disconnect`.
- `Console.ts` is the only file allowed to use `console`.
- The console driver indents the continuation lines of a message and writes control characters other than line breaks and tabs as text, so that logged user input cannot forge an entry or control the terminal. This is deliberately not done in `Logger`: writing entries as lines of text is what causes the problem, so the driver that does so solves it, and structured drivers keep the original text. Any other text-based driver has to do the same.
- The console driver writes the source unchanged, because it comes from code. Never pass user input to `for()`.

## Tests

The logger tests share one logger. Its entries are cleared and its level is reset to the default (`DEBUG`) before each test, so a test that needs another level sets it itself.
