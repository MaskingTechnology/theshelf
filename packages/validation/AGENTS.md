# Validation

Specifics of the validation concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

Validation is synchronous and stateless: there is no connection, and invalid input gives a `ValidationResult`, not an exception.

The schema is part of the program and is tested by its developer, so a mistake in it throws a core error. The data is the opposite: whatever data is passed, validation never throws on it and always returns a `ValidationResult`. The facade has no catch-all that turns schema errors into results.

## Core (`core/src`)

- Each `FieldTypes` value **must be its key** (`DATE_TIME_STRING: 'DATE_TIME_STRING'`), because the Zod driver registers validators under the values and looks them up by the type key in the schema.
- `ValidationSchema<T>` needs an entry for every property of `T`, optional ones included.
- A `Validation` holds at most one type key. Fields are optional unless `required: true`.
- `ArrayConstraints` has the item type key directly on the same object (`ARRAY: { minLength: 1, STRING: { maxLength: 5 } }`), without a per-item `message` or `required`.
- `Validator` logs the schema, never the data.
- `validate` takes the data as `unknown`, so untrusted input needs no cast; `T` only types the schema. The result deliberately does not narrow the data, and there is no type-guard method: callers need the messages of the result, which a guard cannot give.
- `ValidationError` is the base error. Drivers throw `UnknownValidator` for a field without a recognised type key, and `InvalidSchema` for invalid constraints.

Adding a field type touches: `FieldTypes`, a `*Constraints` type, `ValidationTypes`, the `index.ts` exports, a validator registered in the Zod driver's constructor, a test, and `core/README.md`.

## Zod driver (`drivers/zod/src/Zod.ts`)

- The Zod schema built for a schema object is cached in a `WeakMap` keyed by that object, so changing a schema object after its first `validate` has no effect. Pass a new object instead. A schema that fails to build is not cached.
- The object is strict: a key that is not in the schema makes the result invalid.
- The schema is checked while the Zod schema is built, so a schema mistake throws on every `validate` call, before the data is looked at.
- Validators are looked up by type key as written (`STRING`), so a lowercase key (`string`) is not recognised. The first recognised type key of a field wins. A field without one, or an `ARRAY` without an item type, throws `UnknownValidator`.
- Optional fields accept `undefined`, but **not `null`**.
- Array items are always required, so `[undefined]` and sparse arrays are rejected. There is deliberately no option for optional items: an array of optional values is rarely intended. The array's own `required` decides whether the array may be left out, and an empty array is valid unless `minLength` says otherwise.
- There is one message per top-level field: its `message`, or `'Invalid field'`. Issues inside an array item are reported under the array field, and Zod's own messages are discarded.
- Data that is not an object (`null`, an array, a string, `undefined`) gives one message, `INVALID_DATA_MESSAGE`, under the `DATA_FIELD` key (`'$data'`). Invalid data never throws, whatever its structure.

Type specifics:

- `STRING`: `pattern` is unanchored; add `^`/`$` yourself. An invalid pattern throws `InvalidSchema`.
- `NUMBER`: no coercion, so numeric strings are rejected.
- `DATE` and `URL`: require a `Date` or `URL` instance. The `*_STRING` types take strings.
- `DATE_TIME_STRING`: seconds and an offset (`Z` or `±HH:MM`) are required; fractional seconds are optional. `±HHMM`, `±HH` and local date-times without an offset are rejected.
- `URL_STRING`: without `protocols`, only `http` and `https` are accepted, to keep `javascript:` and `data:` URLs out. Other schemes must be listed in `protocols`, and an empty list throws `InvalidSchema`. Protocols go through Zod's `protocol` option and are matched case-insensitively, because the URL parser lowercases the scheme. There is no `hostname` check, so `localhost` and IP addresses are accepted. Surrounding whitespace is accepted; normalising is the caller's job. Control characters anywhere, and a missing `://` for `http`, `https`, `ws`, `wss` and `ftp`, are rejected with `.regex()` checks before the URL check, `.check(z.url({ protocol }))`, because the URL check passes a trimmed and stripped value on and the URL parser silently adds the missing slashes. `file` and other schemes may go without `//`.
- `ENUM`: without `values`, or with an empty list, it throws `InvalidSchema`.

## Tests

- `core/test` tests the `Validator` facade against driver mocks (`test/mocks/`): one returns a fixed `ValidationResult`, the other throws. They cover the logging and the passing on of results and errors, not validation itself.
- `drivers/zod/test` tests the validation behaviour. `performInvalidResultCheck` expects exactly one message, keyed by the schema's first field. Use single-field schemas with it.
- Test inputs stay inline as small objects keyed by the schema's field names (`{ url: VALUES.URLS.HTTPS }`), but every field value comes from a named group in `VALUES` in `values.fixture.ts`. Add new values there, grouped by kind.
- `VALIDATION_SCHEMES` uses `satisfies`, so a typo in a test schema fails to compile. `INVALID_VALIDATION_SCHEMES` is typed loosely on purpose, so it can hold the schema mistakes that the tests expect to throw.
