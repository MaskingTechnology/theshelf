# Logging architecture

How the logging concern is built and why. Behaviour, driver differences and rules are in [AGENTS.md](./AGENTS.md), the shared core + drivers pattern is in the root [AGENTS.md](../../AGENTS.md).

## Purpose

- Writes log entries with a timestamp, level, source and message, from any mix of values.
- Filters entries by level, and turns every value into text before a driver sees it.
- Never breaks the application: neither formatting a value nor a failing driver reaches the caller.
- Leaves to the driver where and in which form an entry is written.

## Context

```mermaid
flowchart LR
    subgraph consumers[Consumers]
        APP[Application]
        FAC["Facades<br/>@theshelf/*"]
        CM["ConnectionManager<br/>@theshelf/connection"]
    end

    subgraph concern[Logging]
        L[Logger]
        CD[ConsoleDriver]
        MD[MemoryDriver]
        VD[VoidDriver]
    end

    subgraph dependencies[Dependencies]
        C["console<br/>Node.js"]
    end

    APP -->|injects driver| L
    APP -.->|passes Logger to| FAC
    APP -.->|passes Logger to| CM
    FAC -->|logs to| L
    CM -->|logs to| L
    L --> CD
    L --> MD
    L --> VD
    CD --> C
```

- **Application**: creates one `Logger` with a driver, and passes it, or a child of it, to the facades.
- **Facades and `ConnectionManager`**: take an optional `Logger`, create a child for their own source, and call it without awaiting the result.
- **No dependencies**: every other package builds against this one, so it depends on nothing but Node.js.
- **Not connectable**: `Logger` and its drivers have no connection for `ConnectionManager` to manage.

## Structure

```mermaid
flowchart TB
    subgraph src["core/src"]
        L[Logger]
    end

    subgraph utils["core/src/utils"]
        IV[interpretValue]
        LS[levelToString]
    end

    subgraph definitions["core/src/definitions"]
        D[[Driver]]
        LOG[[Log]]
        EH[[ErrorHandler]]
    end

    subgraph drivers["core/src/drivers"]
        CD[ConsoleDriver]
        MD[MemoryDriver]
        VD[VoidDriver]
    end

    subgraph errors["core/src/errors"]
        LE[LogError]
        LF[LogFailed]
        IL[InvalidLogLevel]
    end

    L --> IV
    L --> D
    L -->|falls back to| CD
    L --> EH
    L -.->|throws| IL
    D -.->|receives| LOG
    EH -.->|receives| LF
    CD -.->|implements| D
    MD -.->|implements| D
    VD -.->|implements| D
    CD --> LS
    LF -->|extends| LE
    IL -->|extends| LE
```

| Component | Location | Responsibility |
| --- | --- | --- |
| `Logger` | `core/src/Logger.ts` | Facade: filters by level, creates the entry, passes it to the driver and handles driver failures |
| `interpretValue` | `core/src/utils/interpretValue.ts` | Turns any value into text, without ever throwing |
| `levelToString` | `core/src/utils/levelToString.ts` | Gives the name of a level, for drivers that write text |
| `Driver` | `core/src/definitions/interfaces.ts` | Contract of a driver: a single `log` method that receives a `Log` |
| `ConsoleDriver` | `core/src/drivers/Console.ts` | Writes an entry as text to the console, with the console method of its level |
| `MemoryDriver` | `core/src/drivers/Memory.ts` | Keeps the entries, for tests |
| `VoidDriver` | `core/src/drivers/Void.ts` | Drops every entry |
| Errors | `core/src/errors/` | `LogError` as base, `LogFailed` for the error handler, `InvalidLogLevel` for a wrong configuration |

- **`Logger`** does everything that must be the same for every driver: the level, the timestamp, the source and the message.
- **A driver** only writes the finished `Log`. It does not know the level that is configured, nor the values that were logged.
- **The functions in `core/src/utils`** are internal, and not exported by the package.

## Model

```mermaid
classDiagram
    class Logger {
        logLevel
    }

    class Log {
        timestamp
        level
        source
        message
    }

    class LogLevel {
        <<union>>
    }

    class LogFailed {
        cause
        log
    }

    Logger --> LogLevel
    Logger --> Log : creates
    Log --> LogLevel
    LogFailed o-- Log
```

- **`Log`** holds only text and a level: a driver never receives the original values.
- **`LogLevel`** is a number that rises with the severity, so a level is filtered with one comparison.
- **Source**: a path of names, such as `MyApp.CacheStore.Memory`. Every `for` adds one name.
- **Child loggers** share the driver and the error handler, and start with a copy of the log level.

## Flows

### Logging a message (`Logger`)

The five level methods follow this flow.

```mermaid
sequenceDiagram
    participant APP as Caller
    participant L as Logger
    participant IV as interpretValue
    participant D as Driver

    APP->>L: error('Read file', path, error)
    alt level is filtered
        L-->>APP: resolved
    else level is logged
        loop every argument
            L->>IV: interpretValue(argument)
            IV-->>L: text
        end
        L->>L: create Log
        L->>D: log(log)
        D-->>L: resolved
        L-->>APP: resolved
    end
```

- **Filtered messages** are not formatted, so a debug line costs almost nothing when it is turned off.
- **Formatting is synchronous**: the entry holds the values as they were at the moment of the call, also when the caller does not await it.
- **`log`** takes a prepared `Log` and skips the level and the formatting. The level methods end in it as well.

### Handling a driver failure (`Logger`)

```mermaid
flowchart TD
    F["driver rejects or throws"]
    Q{"error handler given?"}
    H["error handler<br/>with LogFailed"]
    HF{"handler fails?"}
    CD["ConsoleDriver<br/>with the original error"]
    CF{"console fails?"}
    I[ignore the failure]
    R["log call resolves"]

    F --> Q
    Q -->|yes| H
    Q -->|no| CD
    H --> HF
    HF -->|yes| CD
    HF -->|no| R
    CD --> CF
    CF -->|yes| I
    CF -->|no| R
    I --> R
```

- **The lost entry** is only given to the error handler, as `log` of the `LogFailed`. The console gets the error of the driver, without the entry.
- **Every lost entry is reported**: failures are not combined or throttled.

### Interpreting a value (`interpretValue`)

| Value | Text |
| --- | --- |
| Primitive or function | The value as text, or `function` |
| Array | Its interpreted values, joined with a space |
| `Error` | Its stack, followed by the interpreted `cause` and inner errors |
| `URL` | Its `origin` and `pathname` |
| Any other object | JSON, in which a nested `Error`, `URL`, `Map`, `Set` and `BigInt` are converted |

- Arrays, errors and objects can contain each other. The ancestors are passed along, so a loop through any mix of them ends in `[Circular]`.

## Key patterns

### Total formatting (`interpretValue`)

- Reading an object can run code of others, such as a getter or a `toJSON`. Every object is therefore read inside a `try`, and becomes `[Unserializable]` when that fails.
- Only ancestors count as circular. An object that appears twice next to each other is written twice.
- Inside JSON, a `URL` is recognized by its original value in the holder, because `JSON.stringify` has already turned it into text.

### Text safety in the driver (`ConsoleDriver`)

- Every entry starts on a new line. The other lines of a message are indented, and control characters are written as text, so that a logged value cannot look like an entry.
- `Logger` and the other drivers keep the original text.

### Error handling

- **`Logger`** throws only `InvalidLogLevel`, when an invalid `logLevel` is set. Its log methods never reject because of a driver.
- **Drivers** can throw any error. `Logger` catches it and wraps it in a `LogFailed` for the error handler.
- **Swallowed**: an error of the error handler itself, and a failure of the console fallback.

## Testing approach

- `logger.spec.ts` tests the levels, sources and formatting with `MemoryDriver`, and driver failures with drivers and handlers that always fail.
- `console.spec.ts` replaces the console methods by spies, and checks the exact text and the method per level. It cannot prove how a terminal or log viewer shows that text.

## Design decisions

- **All drivers in the core**: none of them needs a client library, and the console driver is also the fallback of `Logger`.
- **Text instead of values in a `Log`**: all drivers write the same message, and no driver has to deal with circular or unreadable values. A driver cannot use the original values.
- **Driver failures never reach the caller**: facades log without awaiting, so a rejection would end the process. An awaited log call therefore does not tell whether the entry was written.
- **Console as last resort**: without an error handler, a failing driver would otherwise go unnoticed.
- **Lost entries not on the console**: they can contain data that was meant for another destination.
- **`LogFailed` for the error handler**: an application can pass one generic error handler, and recognize a logging failure by its type.
- **Invalid levels throw**: every comparison with an unknown level is false, so everything would be logged. A configuration mistake has to show at startup.
- **Causes are logged**: they show why something failed, at the risk that an error with a secret in its `cause` ends up in the logs.
- **Only the origin and pathname of a `URL`**: the credentials, query string and fragment can contain secrets.
- **Forged entries prevented in `ConsoleDriver`**: only a driver that writes lines of text has this problem, so structured drivers keep the original text.
