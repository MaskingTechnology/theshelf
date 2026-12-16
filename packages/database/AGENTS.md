# Database

Specifics of the database concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Every read, update and delete takes a `RecordQuery`, not an id. Read by id with `{ id: { EQUALS: id } }`.
- Several fields, and several operators per field, are AND-ed. `AND`/`OR` groups can be nested. Key order in a `RecordSort` is the sort priority.
- `ID = 'id'` is the public id field; drivers map it to their native key.
- Nothing throws a not-found error. `readRecord` returns a `ReadResult` with `record` `undefined`.
- Created and updated data goes through `utils/sanitize.ts`, which strips all HTML from top-level strings and entity-encodes the rest (`'Tom & Jerry'` is stored as `'Tom &amp; Jerry'`). Queries are not sanitized, so a query for the raw string does not match the stored one.
- `errors/InvalidQueryValue.ts` is neither exported nor used.
- `Database` logs only the record type, never data or queries.

## Driver differences

| | Memory | MongoDB |
|---|---|---|
| Generated id | Zero-padded counter string (`'00000001'`) | `ObjectId` instance, despite the `string` type. A string version of it in a query does not match |
| Duplicate `id` on create | Accepted, both records stored | Duplicate key error |
| Update count | Matched records | Modified records; unchanged documents count as 0 |
| `EQUALS` / `NOT_EQUALS` | Loose `==` / `!=` | Strict `$eq` / `$ne` |
| `CONTAINS` / `STARTS_WITH` / `ENDS_WITH` on a missing or non-string field | Throws `TypeError` | Does not match |
| Non-JSON values (`Date`, ...) in queries | Compared against `JSON.stringify(value)`, so they do not match | Native BSON comparison |
| Unknown sort direction | Descending | Ascending |
| Order without a sort | Insertion order | Not guaranteed |
| `disconnect` | Clears all data | Keeps data |

## Memory driver

- Queries are compiled to JavaScript with `new Function`, with field names unescaped. Never pass untrusted field names.
- An empty `AND`/`OR` array produces invalid code and throws.
- Returned records are shallow copies, but `createRecord` stores the passed object itself.

## MongoDB driver

- `connected` follows the server heartbeat. After a failed heartbeat, `Database.connect` connects again and leaves the old client open.
- `fields` is applied client-side, after fetching full documents.
- Collections are created on first use. There is no index or schema management.

## Tests

`SEEDS.withEverything()` recreates five pizzas with ids `'1'` to `'5'`. Expected search results depend on that insertion order.
