# Caching

Specifics of the caching concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Drivers receive and return a whole `CacheItem`; `CacheStore.get` unwraps it to the value.
- `CacheStore.set` validates the TTL (finite and `> 0`, otherwise `InvalidTTL`) before checking the connection. Drivers can rely on a received `ttl` being valid or `undefined`.
- `CacheStore` logs keys, never values.

## Driver differences

| | Memory | Redis |
|---|---|---|
| No `ttl` given | Expires after the default TTL (constructor argument, 60 s) | **Never expires** |
| TTL precision | Milliseconds | Rounded up to whole seconds, minimum 1 s |
| Storage | Value by reference, no serialization | Whole `CacheItem` as JSON: a `Date` comes back as a string, `undefined` fields disappear |
| `disconnect` | Clears all entries | Keeps entries |

## Memory driver

- Expired entries are removed on `get` and by a cleanup timer that runs while connected.
- An entry is still valid at exactly its `expiresAt`; it expires once `Date.now()` is past it.

## Tests

The expiry test waits on a real timer with a 1 ms TTL. Keep TTL-based tests that short.
