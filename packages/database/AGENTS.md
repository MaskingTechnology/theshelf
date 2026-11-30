# AGENTS.md

Guidance for agents working in the **database** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to the database.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/database` | `Database` facade, `Driver` interface, query/sort types and constants, result classes, errors, in-memory driver |
| `drivers/mongodb` | `@theshelf/database-driver-mongodb` | MongoDB driver built on the official `mongodb` client |

The core peers on `@theshelf/logging` and has `sanitize-html` as a runtime dependency. The MongoDB driver peers on the core and has `mongodb` as its only runtime dependency. `@theshelf/logging-driver-database` consumes this core (it writes logs via `createRecord`), so interface changes ripple there too.

Only the core has tests. They run against the in-memory driver. Unlike most packages, the core's `review` script also runs the tests.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Changing it is a breaking change for every driver, so update the MongoDB driver in the same change.
- `definitions/types.ts`: a query is a map of `field -> { OPERATOR: value }` (several fields and several operators per field are AND-ed), or `{ AND: [...] }` / `{ OR: [...] }`, nestable. `RecordSort` is `field -> 'ASCENDING' | 'DESCENDING'`; key order is sort priority.
- `definitions/constants.ts`: `ID = 'id'` is the public id field; drivers map it to their native key.
- `Database.ts`: delegates to the driver with the usual try/log/rethrow shape through an optional `Logger`.
  - `connect`/`disconnect` are no-ops when already in the target state; every CRUD call throws `NotConnected` otherwise.
  - Every read/update/delete takes a `RecordQuery`, not an id. Read by id with `{ id: { EQUALS: id } }`.
  - `readRecord` returns a `ReadResult` with `record` `undefined` when nothing matches; nothing throws a not-found error.
  - `createRecord`, `updateRecord(s)` run data through `utilities/sanitize.ts` first. Queries are not sanitized.
- `utilities/sanitize.ts`: strips **all** HTML from top-level string values and entity-encodes the rest (`'Tom & Jerry'` is stored as `'Tom &amp; Jerry'`, `'1 < 2'` as `'1 &lt; 2'`). Nested objects/arrays are not touched. A query for the raw string will not match the stored, encoded one.
- `results/`: thin wrappers (`count`, `found`/`notFound`, `hasChanges`/`noChanges`). Exported as types only.
- `errors/`: `DatabaseError` and `NotConnected`. Drivers use these rather than defining their own.
- `drivers/Memory.ts`: exported as `MemoryDriver`, intended for tests.

## Driver behaviour

The drivers do not behave identically. Do not let tests written against the memory driver imply guarantees MongoDB does not give.

| | Memory | MongoDB |
|---|---|---|
| Generated id | Counter string, zero-padded to 8 digits (`'00000001'`) | `ObjectId` instance, returned as-is despite the `string` type. A string version of it in a query will not match |
| Duplicate `id` on create | Accepted, both records stored | Duplicate key error |
| `id` mapping | Stored as `id` | Mapped to `_id` in queries, sorts, update data and results |
| Update count | Matched records (re-setting the same value counts) | `modifiedCount` (unchanged documents count as 0) |
| `EQUALS` / `NOT_EQUALS` | Loose `==` / `!=` | Strict `$eq` / `$ne` |
| `CONTAINS` / `STARTS_WITH` / `ENDS_WITH` | Literal string match; throws `TypeError` if the field is missing or not a string | `$regex`, value **not escaped** (regex metacharacters are interpreted) |
| Non-JSON values (`Date`, ...) in queries | Compared against `JSON.stringify(value)`, so they do not match | Native BSON comparison |
| Unknown sort direction | Treated as descending | Treated as ascending |
| `fields` projection | Picks fields; missing ones become `undefined` | Same, done client-side after fetching full documents |
| `disconnect` | Clears all data | Keeps data |
| `connected` | Internal flag | Flag updated by `close` and server heartbeat events |

Memory driver details:

- Queries are compiled to JavaScript with `new Function`, interpolating field names unescaped (`record.${key}`). Never pass untrusted field names.
- Returned records are shallow copies, but `createRecord` stores the passed object itself. Through `Database` this is the sanitized copy.
- The `memory` getter and `clear()` throw `NotConnected` while disconnected. `clear()` is an extra, non-interface operation.
- An empty `AND`/`OR` array produces invalid generated code and throws.

MongoDB driver details:

- `connect` wraps failures in `DatabaseError('Database connection failed: ...')`; `disconnect` throws `NotConnected` when no client exists.
- `connect` does not close an existing client. After a heartbeat failure sets `connected` to false, `Database.connect` calls it again and the old client is left open.
- Collections are created implicitly on first use; there is no index or schema management.

## Logging rule

`Database` logs only the record type, never data or queries. Records can hold user data, so keep it that way.

## Tests (`core/test`)

- `fixtures/database.fixture.ts` creates one module-level `Database` with a `MemoryDriver`. `SEEDS.withEverything()` deletes all pizzas and recreates five with explicit ids `'1'`..`'5'` before each test.
- Queries, sorts, records, expected results and values each have their own fixture file. Add new test data there rather than inlining it.
- Expected search results depend on insertion order (no sort means insertion order in memory; MongoDB gives no such guarantee).

## Working here

```bash
npm run review -w packages/database/core
npm run review -w packages/database/drivers/mongodb
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/mongodb/README.md`. The concern-level `README.md` lists the packages.
