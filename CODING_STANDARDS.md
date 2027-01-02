# Coding standards

How code in The Shelf is written. The package structure, the roles of cores, facades and drivers, and the test setup are in [AGENTS.md](./AGENTS.md).

ESLint (`eslint.config.mjs`) enforces Allman braces, semicolons, `import type` for type-only imports and no `console`, on top of the strict and stylistic typescript-eslint presets. The rest of this document is up to the author and reviewer.

## Files

- A file exports one class or function, as its default export, and is named after it: `CacheStore.ts`, `generateId.ts`. Types and constants in `definitions/` are named exports.
- Every file starts with an empty line and ends with a newline. Indent with 4 spaces, and use single quotes.
- The contents are ordered: imports, types, constants, then the class or function.

| Folder in `src/` | Contents |
| --- | --- |
| `definitions/` | `interfaces.ts`, `types.ts` and `constants.ts` |
| `drivers/` | Drivers that are part of the core |
| `errors/` | One error class per file |
| `utils/` | Helper functions |

`index.ts` only re-exports, in this order: definitions, errors, drivers, and the main class as `default`.

```ts
export type { Driver } from './definitions/interfaces.js';

export { default as CachingError } from './errors/CachingError.js';

export { default as MemoryDriver } from './drivers/Memory.js';

export { default } from './CacheStore.js';
```

## Imports

- Relative imports carry a `.js` extension, as strict ESM requires.
- Node.js built-ins use the `node:` prefix.
- The order is: Node.js built-ins, third-party packages, `@theshelf/*` packages, relative imports. Separate the groups with an empty line.
- Put types in their own `import type` statement, rather than `type` inside a mixed import.

## Naming

| What | Style | Example |
| --- | --- | --- |
| Classes, types, interfaces | PascalCase | `CacheStore`, `RecordQuery` |
| Constant objects | Plural PascalCase, with UPPER_SNAKE_CASE keys | `LogLevels.DEBUG` |
| Other module-level constants | UPPER_SNAKE_CASE | `DEFAULT_TTL` |
| Methods and functions | camelCase, starting with a verb | `readRecord`, `#createId` |
| State | Getter without a `get` or `is` prefix | `connected`, `notFound` |
| Driver configuration type | Technology plus `Configuration` | `RedisConfiguration` |

Give magic numbers and strings a named constant at the top of the file.

## Types

- Use `interface` for a contract that classes implement (`Driver`, `Connectable`), and `type` for everything else.
- Use an `as const` object with a derived type instead of an `enum`.

  ```ts
  export const States =
  {
      CONNECTED: 'CONNECTED',
      DISCONNECTED: 'DISCONNECTED'
  } as const;

  export type State = typeof States[keyof typeof States];
  ```

- Use `unknown` for values of an unknown type. Use `any` only where the types of a library leave no choice.
- Use `undefined` for a missing value. `null` appears only where a library or the language returns it, and is converted at that point.
- Declare the return type of functions and methods. Leave it to inference only where spelling it out hurts readability, as with the Zod types.
- Leave out the return type of getters: `get name() { return Fetch.name; }`. An interface still needs it.
- Do not add `| undefined` to an optional parameter: `headers?: Record<string, string>`.

## Classes

- Private members use `#name`, not the `private` keyword. Expose state through getters, not public fields.
- Fields are `readonly` unless they are reassigned. `readonly` fields come first.
- Members are ordered: fields, constructor, getters and setters, public methods, private methods.
- Put a getter directly before the setter of the same name.
- Write a getter that only returns a value on one line: `get logLevel() { return this.#logLevel; }`.
- Refer to the name of a class with `CacheStore.name`, not `this.constructor.name`. The base error classes are the exception, because there the name must be that of the subclass.

## Control flow

- Compare explicitly: `=== true`, `=== false`, `=== undefined`. Do not negate with `!`, and do not rely on truthiness. Only a check that already gives a boolean, such as `Array.isArray(value)` or `instanceof`, is used as it is.
- Return early instead of nesting. A short guard may be on one line; everything else gets braces.

  ```ts
  if (entry === undefined) return;

  if (this.connected === false)
  {
      throw new NotConnected();
  }
  ```

- Use `??` for default values, not `||`.
- Put an empty line around blocks, and between the steps of a method.

## Async

- Use `async`/`await`, not `.then()`.
- Inside a `try`, use `return await`. Without the `await`, a rejection skips the `catch`.
- Run independent operations in parallel with `Promise.all`.
- Call `unref()` on background timers, and clear them on `disconnect`, so they never keep the process alive.

## Facade operations

```ts
async readFile(path: string): Promise<Buffer>
{
    this.#logger?.debug('Reading file', path);

    try
    {
        this.#validateConnection();

        return await this.#driver.readFile(path);
    }
    catch (error)
    {
        this.#logger?.error('Read file', path, 'failed with error', error);

        throw error;
    }
}
```

- The debug message says what is happening (`Reading file`), the error message what failed (`Read file ... failed with error`).
- Pass values and errors as separate arguments instead of building a string. The logger formats them.

## Errors

- The base error of a package ends in `Error` (`CachingError`). The others are named after what went wrong, without that suffix: `NotConnected`, `FileNotFound`, `InvalidTTL`.
- The base error sets `name` and the stack trace; copy its constructor from another core. A subclass only sets the message.
- A subclass takes the relevant value, not a finished message: `new FileNotFound(path)`.
- An error that wraps another one takes it as its last parameter, `cause: unknown`, instead of `ErrorOptions`: `new LogFailed(log, error)`. The base error passes the cause on with `super(message, { cause })`.
- Messages are short, without a full stop: `Cache store not connected`, `File not found: hello.txt`.

## Comments

- Write a comment only to explain **why**, such as a deliberate deviation or a security reason. Use names and small methods to show what the code does.
- The public API is documented in the package `README.md`, not in JSDoc.
- Turn an ESLint rule off only for a single file, at the top of that file.

## Tests

- A spec is named after the class it tests, in camelCase: `cacheStore.spec.ts`. Fixtures are named `<subject>.fixture.ts`, and specs import them through `fixtures/index.ts`.
- The outer `describe` has the name of the class. Inner ones group by operation (`.readFile(path)`) or by behaviour (`availability`).
- Test names start with `should`: `should not read non-existing files`.
- Separate arranging, acting and asserting with empty lines.
- Check for an expected error by comparing it with a complete instance:

  ```ts
  const promise = fileStore.readFile(VALUES.FILENAMES.UNKNOWN);

  await expect(promise).rejects.toStrictEqual(new FileNotFound(VALUES.FILENAMES.UNKNOWN));
  ```
