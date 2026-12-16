# Connection

Specifics of the connection package. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

This is a single package without a core/driver split: sources are in `src/`, tests in `test/`.

## Connectable

The facades satisfy the `Connectable` interface structurally, without importing it. Changing it affects `IdentityProvider`, `CacheStore`, `Database`, `EventBroker`, `FileStore` and `NotificationService`.

## ConnectionManager

- `connect()` only acts in `DISCONNECTED`, `disconnect()` only in `CONNECTED`. Any other state logs a warning and returns; a call during one in progress gets the pending promise.
- Connect failures are logged and **swallowed**, so startup never blocks. Monitoring starts even when the first attempt failed, and retries from there.
- Disconnect failures are logged and rethrown. The state returns to `CONNECTED`, but monitoring is not restarted.
- Monitoring is a self-rescheduling `setTimeout`, so checks never overlap. There is no backoff and no retry limit.
- The manager trusts `connectable.connected` for health. Its own `state` is only corrected on a failed check.

## Gotchas

- A parallel `connect()` caller receives the connectable's raw promise, so it sees a rejection that the first caller does not.
- After a failed connect, or during a reconnect, `disconnect()` is refused and monitoring keeps retrying in the background.
- `disconnect()` while a monitoring tick is awaiting a reconnect does not stop monitoring: the tick reschedules itself.
- `ConnectionManager.ts` and the logger fixture import from `logging/core/dist` by relative path instead of from `@theshelf/logging`.

## Tests

- Assertions check exact log messages, order and counts. Adding or rewording a log line breaks them.
- The monitoring test relies on real timers: sleeps of 25 and 42 ms against a 10 ms monitoring timeout and a 30 ms connect delay.
