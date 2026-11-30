# AGENTS.md

Guidance for agents working in the **caching** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to caching.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/caching` | `CacheStore` facade, `Driver` interface, `CacheItem` type, errors, in-memory driver |
| `drivers/redis` | `@theshelf/caching-driver-redis` | Redis driver built on `redis` (node-redis) |

The core peers on `@theshelf/logging`. The Redis driver peers on the core and has `redis` as its only runtime dependency.

Only the core has tests. They run against the in-memory driver.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Changing it is a breaking change for every driver, so update the Redis driver in the same change.
- `definitions/types.ts`: `CacheItem<T>` with `key`, `value` and an optional `ttl` in milliseconds. Drivers receive and return the whole item; `CacheStore.get` unwraps it to the value.
- `CacheStore.ts`: delegates to the driver and wraps each call with debug/error logging through an optional `Logger`. Follow the same try/log/rethrow shape when adding operations.
  - `connect`/`disconnect` are no-ops when already in the target state.
  - `get`, `set` and `delete` throw `NotConnected` without a connection.
  - `set` validates the TTL (finite and `> 0`, otherwise `InvalidTTL`) before checking the connection. Drivers can rely on a received `ttl` being valid or `undefined`.
- `errors/`: everything extends `CachingError`. Drivers throw the core's errors rather than defining their own.
- `drivers/Memory.ts`: exported as `MemoryDriver`, intended for tests.

## Driver behaviour

The two drivers do not behave identically. Keep these differences in mind, and do not let tests written against the memory driver imply guarantees Redis does not give.

| | Memory | Redis |
|---|---|---|
| No `ttl` given | Expires after the default TTL (constructor argument, 60 s) | **Never expires** |
| TTL precision | Milliseconds | Rounded up to whole seconds, minimum 1 s (`EX`) |
| Storage | Stores the value by reference, no serialization | Stores the whole `CacheItem` as JSON, so values must be JSON-serializable (`Date` comes back as a string, `undefined` fields disappear) |
| `disconnect` | Clears all entries | Keeps entries (`quit`) |
| `connected` | Internal flag | `client.isReady` |

Memory driver details:

- Expired entries are removed lazily on `get` and by a cleanup timer (every 3 s) started on `connect` and stopped on `disconnect`. The timer is `unref`'d so it never keeps the process alive.
- An entry is still valid at exactly its `expiresAt`; it expires once `Date.now()` is past it.
- The constructor validates the default TTL and throws `InvalidTTL`.
- `clear()` is an extra, non-interface operation used by the test fixtures.

## Logging rule

`CacheStore` logs keys, never values. Cached values can hold user or session data, so keep it that way when adding or changing operations.

## Tests (`core/test`)

- `fixtures/cacheStore.fixture.ts` creates one module-level `CacheStore` with a `MemoryDriver`. `SEEDS.withItems()` clears the driver and seeds two items before each test.
- `fixtures/values.fixture.ts` holds keys, values and TTLs. Add new test data there rather than inlining it.
- The expiry test waits on a real timer with a 1 ms TTL. Keep TTL-based tests short to avoid slowing the suite.

## Working here

```bash
npm run review -w packages/caching/core
npm run test -w packages/caching/core
npm run review -w packages/caching/drivers/redis
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/redis/README.md`. The concern-level `README.md` lists the packages.
