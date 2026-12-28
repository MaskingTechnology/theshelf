# Validation

Specifics of the validation concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

Validation is synchronous and stateless: there is no connection, and invalid input gives a `ValidationResult`, not an exception. The tests live in `drivers/zod/test`.

## Core (`core/src`)

- Each `FieldTypes` value **must be its key in lowercase** (`DATE_TIME_STRING` -> `'date_time_string'`), because the Zod driver looks validators up with `key.toLowerCase()`.
- `ValidationSchema<T>` needs an entry for every property of `T`, optional ones included.
- A `Validation` holds at most one type key. Fields are optional unless `required: true`.
- `ArrayConstraints` has the item type key directly on the same object (`ARRAY: { minLength: 1, STRING: { maxLength: 5 } }`), without a per-item `message` or `required`.
- `Validator` logs the schema, never the data.
- `ValidationError` and `UnknownValidator` are exported but never thrown.

Adding a field type touches: `FieldTypes`, a `*Constraints` type, `ValidationTypes`, the `index.ts` exports, a validator registered in the Zod driver's constructor, a test, and `core/README.md`.

## Zod driver (`drivers/zod/src/Zod.ts`)

- Every `validate` call builds a new Zod schema; nothing is cached.
- The object is strict: a key that is not in the schema makes the result invalid.
- The first recognised type key of a field wins. Without one, the field always fails (`z.never()`).
- Optional fields accept `undefined`, but **not `null`**.
- Array items are always required, so `[undefined]` and sparse arrays are rejected. The array's own `required` decides whether the array may be left out, and an empty array is valid unless `minLength` says otherwise.
- There is one message per top-level field: its `message`, or `'Invalid field'`. Issues inside an array item are reported under the array field, and Zod's own messages are discarded.
- Data that is not an object (`null`, an array, a string, `undefined`) gives one message, `INVALID_DATA_MESSAGE`, under the `DATA_FIELD` key (`'$data'`). Invalid data never throws, whatever its structure.

Type specifics:

- `STRING`: `pattern` is unanchored; add `^`/`$` yourself. An invalid pattern throws.
- `NUMBER`: no coercion, so numeric strings are rejected.
- `DATE` and `URL`: require a `Date` or `URL` instance. The `*_STRING` types take strings.
- `DATE_TIME_STRING`: seconds and an offset (`Z` or `±HH:MM`) are required; fractional seconds are optional. `±HHMM`, `±HH` and local date-times without an offset are rejected.
- `URL_STRING`: without `protocols`, only `http` and `https` are accepted, to keep `javascript:` and `data:` URLs out. Other schemes must be listed in `protocols`. `protocols` are matched case-sensitively.
- `ENUM`: without `values`, every value is rejected.

## Tests

`performInvalidResultCheck` expects exactly one message, keyed by the schema's first field. Use single-field schemas with it.
