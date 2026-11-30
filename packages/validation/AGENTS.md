# AGENTS.md

Guidance for agents working in the **validation** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to validation.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/validation` | `Validator` facade, `Driver` interface, schema types, `FieldTypes` constants, `ValidationResult`, errors |
| `drivers/zod` | `@theshelf/validation-driver-zod` | Zod (v4) driver |

The core peers on `@theshelf/logging`. The Zod driver peers on the core and has `zod` as its only runtime dependency.

Unlike most cores, this one ships **no in-memory driver**, and the tests live in the **Zod driver**, not the core. The driver's `review` script also runs the tests; the core has no `test` script.

Validation is **synchronous** and stateless: there is no `connect`/`disconnect`, and an invalid input is a normal `ValidationResult`, not an exception.

## Core (`core/src`)

- `definitions/constants.ts`: `FieldTypes` maps each schema key to a lowercase string, plus `MAX_EMAIL_LENGTH` (320) and `MAX_URL_LENGTH` (2083). The value **must be the key lowercased** (`DATE_TIME_STRING` -> `'date_time_string'`): the Zod driver finds the validator with `key.toLowerCase()`.
- `definitions/types.ts`: the schema types.
  - `ValidationSchema<T>` is `Record<keyof T, Validation>`, so every property of `T`, optional ones included, needs an entry.
  - `Validation` is `{ message?, required? }` plus at most one type key (`STRING`, `NUMBER`, `ARRAY`, ...) holding that type's constraints. Type keys are upper case; `message` and `required` are not.
  - `ArrayConstraints` is `minLength`/`maxLength` plus the item type key directly on the same object (`ARRAY: { minLength: 1, STRING: { maxLength: 5 } }`). There is no `validations` wrapper and no per-item `message`/`required`.
  - `required` defaults to optional; only `required: true` makes a field mandatory.
- `definitions/interfaces.ts`: the `Driver` interface (`name` getter, `validate`). Changing it is a breaking change, so update the Zod driver in the same change.
- `Validator.ts`: delegates to the driver and wraps the call with debug/error logging through an optional `Logger`. It logs the **schema, never the data**; keep it that way, since validated input is often user data.
- `ValidationResult.ts`: `invalid` plus a `Map<field, message>`; the map is empty when valid.
- `errors/`: `ValidationError` (base) and `UnknownValidator`. Both are exported but nothing in this concern throws them.
- `index.ts`: exports the constraint types one by one. Add new types there too (`URLStringConstraints` is currently missing).

Adding a field type touches: `FieldTypes`, a `*Constraints` type, `ValidationTypes`, the `index.ts` exports, a validator registered in the Zod driver's constructor, a test, and `core/README.md`.

## Zod driver (`drivers/zod/src/Zod.ts`)

Exported as `ZodDriver`. Every `validate` call builds a fresh Zod object schema; nothing is cached.

- The object is `.strict()`: keys not in the schema make the result invalid, reported under that key with `'Invalid field'`.
- For each field, the **first** key (in object order) that matches a registered validator wins; other type keys are ignored. A field without a recognised type key becomes `z.never()`, so it always fails.
- Optional fields use `.optional()`: `undefined` or absent is accepted, **`null` is rejected**.
- Messages are per top-level field only: any issue, including one inside an array item, is reported under `issue.path[0]` with that field's `message`, falling back to `'Invalid field'`. Zod's own issue messages are discarded.
- Array items are validated with the same lookup, but items are always optional (`required` is never set on the item), so `[undefined]` passes the item check.
- Type specifics:
  - `STRING.pattern` goes through `new RegExp(pattern)` unanchored; add `^`/`$` yourself. An invalid pattern throws, which `Validator` logs and rethrows.
  - `NUMBER` is `z.number()`; numeric strings are rejected (no coercion).
  - `DATE` requires a valid `Date` object; `DATE_STRING`, `DATE_TIME_STRING` and `TIME_STRING` use `z.iso.date/datetime/time` on strings.
  - `URL` requires a `URL` instance; `URL_STRING` is a string validated by `z.url()` with a `MAX_URL_LENGTH` cap. `protocols` adds a case-sensitive `^(p1|p2):` regex (protocols are regex-escaped).
  - `EMAIL` is `z.email()` capped at `MAX_EMAIL_LENGTH`.
  - `ENUM` without `values` becomes `z.enum([])`, which rejects every value.

## Tests (`drivers/zod/test`)

- `fixtures/validator.fixture.ts` creates one module-level `Validator` with a `ZodDriver`.
- `fixtures/validationSchemes.fixture.ts` holds one schema per type plus `OPTIONAL` and `MIXED_SCHEMA`; `fixtures/values.fixture.ts` holds the expected messages. Add new data there rather than inlining it.
- `performInvalidResultCheck` expects exactly one message, keyed by the schema's first field. Single-field schemas keep that assumption valid.

## Working here

```bash
npm run review -w packages/validation/core
npm run review -w packages/validation/drivers/zod
npm run test -w packages/validation/drivers/zod
```

Build the core before the driver: the driver (and its tests) resolve `@theshelf/validation` from the core's `dist/`. The root `npm run review` handles this order.

When the schema types or API change, update `core/README.md` (it documents every type and its constraints) or `drivers/zod/README.md`. The concern-level `README.md` lists the packages.
