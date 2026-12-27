
# Logging core | The Shelf

This package contains the definition of the logging operations. It uses an interchangeable driver system for performing the actual operations. A console, in-memory and void driver is included.

## Installation

```bash
npm install @theshelf/logging
```

## How to use

The basic set up looks like this.

```ts
import Logger, { MemoryDriver } from '@theshelf/logging';

const driver = new MemoryDriver();
const logger = new Logger(driver, 'MyApp'); // the source is optional, default: 'Unknown'

// Perform operations with the logger instance
```

Each log entry carries the `source` of the logger that created it.

## Configuration

The logger has a configurable log level.

```ts
import { LogLevels } from '@theshelf/logging';

logger.logLevel = LogLevels.DEBUG; // default level
```

To configure the level from the environment, look it up by its name. Give a default for a missing variable.

```ts
const levelName = process.env.LOG_LEVEL;

logger.logLevel = levelName === undefined
    ? LogLevels.INFO
    : LogLevels[levelName as keyof typeof LogLevels];
```

The names are in uppercase: `DEBUG`, `INFO`, `WARN`, `ERROR` and `FATAL`. Any other name, including a lowercase one, gives an invalid level. Setting an invalid level throws an `InvalidLogLevel` error, so that a configuration mistake shows at startup. Do not add the default after the lookup (`LogLevels[...] ?? LogLevels.INFO`), because that hides a misspelled name.

### Driver failures

Logging never breaks the application. When the driver fails, by rejecting or by throwing, the logger catches the error. An awaited log call therefore resolves, even if the entry is lost.

An optional error handler receives a `LogFailed` error, with the original error of the driver as `cause` and the lost log entry as `log`. Child loggers use the same handler.

```ts
import Logger from '@theshelf/logging';
import type { ErrorHandler } from '@theshelf/logging';

const handleError: ErrorHandler = (error) =>
{
    console.error(error.message, error.cause); // 'Logging failed' and the error of the driver

    // For example, count or store the lost entry (error.log)
};

const logger = new Logger(driver, 'MyApp', handleError);
```

All errors of this package extend `LogError`. Their types let a generic error handler of the application recognize them.

```ts
import { LogError, LogFailed } from '@theshelf/logging';

const handleError = (error: unknown) =>
{
    if (error instanceof LogFailed) { /* handle the lost entry (error.log) */ }
    else if (error instanceof LogError) { /* handle any other logging error */ }
};
```

The message and the serialized form of a `LogFailed` error do not contain the lost entry, because it may contain sensitive data. Read it from `log` when needed.

Without a handler, or when the handler itself fails, the logger writes the error of the driver with the [console driver](#console), at error level. The lost entry is not written, because it may contain data that does not belong on the console.

## Operations

```ts
// Log debug
await logger.debug(message);

// Log info
await logger.info(message);

// Log warning
await logger.warn(message);

// Log error
await logger.error(message);

// Log fatal
await logger.fatal(message);

// Log multiple messages (works for all levels)
await logger.info(message1, message2, ...);

// Logging multiple types of values (works for all levels)
await logger.info('string', new Error('Oops...'), 42, [ 'a', 3.14 ], { name: 'John Doe', age: null });

// Create a child logger with a nested source ('MyApp.Database')
// The child uses the same driver and copies the current log level
const databaseLogger: Logger = logger.for('Database');

// Pass a prepared log entry straight to the driver (bypasses the log level)
await logger.log({ timestamp: new Date().toISOString(), level: LogLevels.INFO, source: 'MyApp', message: 'Started' });
```

**Note** that `fatal` is always logged, regardless of the log level.

## Value interpretation

The logger supports the following types of values:

* Strings (logged as they are) and all other primitive types, including null and undefined (converted to text)
* Functions (logged as the text `function`)
* Errors (the stack if available or else the message, followed by the cause as `Caused by: ...` and the errors of an `AggregateError` as `Inner error: ...`, all interpreted as well)
* Arrays (all values will be interpreted and concatenated with a space between them)
* URLs (only the origin and pathname)
* Maps (written as a JSON array of entries) and sets (as a JSON array of values)
* All other objects (written as JSON)

Values inside an object, map or set become part of its JSON. They differ from values that are logged directly or in an array:

* Arrays are written as JSON arrays, so `[1, 2]` is logged as `1 2`, but `{ ids: [1, 2] }` as `{"ids":[1,2]}`.
* Errors, URLs and big integers are written as JSON strings.
* Functions, symbols and undefined follow the rules of `JSON.stringify`: they are left out of objects, and become `null` in arrays, maps and sets.

The credentials, query string and fragment of a `URL` object are left out, because they can contain secrets such as passwords and tokens. **Note** that this does not apply to a URL that is logged as a string.

Logging a value never throws. Circular references are logged as `[Circular]`, and objects that cannot be serialized as `[Unserializable]`.

In case multiple messages are given, they will be concatenated with a space between them.

## Drivers

There are three drivers included in this package.

### Void

Dummy driver that doesn't log anything (suited for testing). It doesn't have any configuration options or additional operations.

### Memory

In-memory logging (suited for testing). It doesn't have any configuration options, but has some additional operations.

```ts
// Get a copy of the list of logged entries
const logs: Log[] = driver.logs;

// Clear the memory
driver.clear();
```

### Console

Driver based on the Node.js console. It doesn't have any configuration options or additional operations.

Every entry starts on a new line. To prevent logged values, such as user input, from forging entries or controlling the terminal:

* Continuation lines of a message, such as those of a stack trace, are indented with four spaces.
* Control characters other than line breaks and tabs are written as text, for example `\u001b` for the escape character. This includes a carriage return that is not part of a line break, and the Unicode line and paragraph separators.

**Note** that the logger passes the original message to every driver. A custom driver that writes entries as lines of text has to handle line breaks and control characters itself.
