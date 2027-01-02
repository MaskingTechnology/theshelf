# Validation

Specifics of the validation concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

## Core (`core/src`)

- Validation is synchronous and not connectable. A schema mistake throws a core error; data **never** throws, whatever its structure. Do not add a catch-all in the facade.
- Each `FieldTypes` value **must be its key** (`DATE_TIME_STRING: 'DATE_TIME_STRING'`), because the Zod driver registers validators under the values and looks them up by the keys in the schema.

Adding a field type touches: `FieldTypes`, a `*Constraints` type, `ValidationTypes`, the `index.ts` exports, a validator registered in the Zod driver's constructor, a test, and `core/README.md`.

## Zod driver (`drivers/zod/src/Zod.ts`)

- The built Zod object and the field messages are cached per schema object in a `WeakMap`, so changing a schema object after its first `validate` has no effect. A schema that throws while building is not cached.
- The first key of a field with a registered validator decides its type, and keys are matched as written: a lowercase `string` is not a type. A type key whose value is `undefined` (`STRING: rules.name` with a missing value) is skipped as if it were absent.
- `URL_STRING` runs its `.max()` and `.regex()` checks on the raw string, **before** `.check(z.url({ protocol }))`: the URL check passes a trimmed value on, and the URL parser silently adds a missing `//`.

## Security rules

- `Validator` logs the schema, never the data.
- `URL_STRING` without `protocols` accepts only `http` and `https`, which keeps `javascript:` and `data:` URLs out. Keep that default.
- `URL_STRING` rejects control, format and separator characters (`\p{Cc}`, `\p{Cf}`, `\p{Zl}`, `\p{Zp}`), because the URL parser silently drops some of them, such as a soft hyphen in a host (`exa\u00ADmple.com` becomes `example.com`). The accepted cost: emoji ZWJ sequences, and hosts that need ZWJ or ZWNJ and aren't encoded as punycode, are invalid. Keep the categories.

## Tests

- `core/test` covers only the facade's logging and the passing on of results and errors, not validation itself.
- `performInvalidResultCheck` in `drivers/zod/test` expects exactly one message, keyed by the schema's first field. Use single-field schemas with it.
- Test inputs stay inline as small objects keyed by field name (`{ url: VALUES.URLS.HTTPS }`); every field value comes from a named group in `VALUES` in `values.fixture.ts`.
- `VALIDATION_SCHEMES` uses `satisfies`, so a typo in a test schema fails to compile. `INVALID_VALIDATION_SCHEMES` is typed loosely on purpose, to hold the schema mistakes the tests expect to throw.
- No command type-checks the test files, so `npm run review` does not catch type errors in them.
