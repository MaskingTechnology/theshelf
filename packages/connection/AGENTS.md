# AGENTS.md

Guidance for agents working in the **connection** package. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to connection.

## Package

Unlike the other concerns, this is a single package with no core/driver split: sources live directly in `src/` and tests in `test/`. It is published as `@theshelf/connection` and peers only on `@theshelf/logging`. It has no runtime dependencies.

Its `review` script runs build, lint **and** test.

## Source (`src`)

- `definitions/interfaces.ts`: the `Connectable` interface, a `connected` getter plus `connect()`/`disconnect()` returning promises. `IdentityProvider`, `CacheStore`, `Database`, `EventBroker`, `FileStore` and `NotificationService` satisfy it structurally. `Http`, `Logger` and `Validator` do not. Changing this interface affects every one of those facades.
- `definitions/constants.ts`: `States` (`DISCONNECTED`, `CONNECTING`, `CONNECTED`, `DISCONNECTING`) and the `State` type.
- `ConnectionManager.ts`: the default export. Constructed as `new ConnectionManager({ name, connectable, monitoringTimeout? }, logger?)`. The logger is the optional **second argument**, not part of the configuration. It logs through `logger.for('ConnectionManager').for(name)`.
- `index.ts`: exports `States`, the types and `ConnectionManager` as default.

## Behaviour

- `connect()` only acts in `DISCONNECTED`. A call during an in-flight connect gets the pending promise and a `Connect already in progress` warning; any other state logs `Connect in invalid state` and returns.
- `disconnect()` only acts in `CONNECTED`. It stops monitoring first, then disconnects. Parallel calls get the pending promise, like `connect()`.
- Connect failures are logged and **swallowed** (state back to `DISCONNECTED`), so startup never blocks. Monitoring starts after `connect()` even when the first attempt failed, and retries from there.
- Disconnect failures are logged and rethrown, and the state returns to `CONNECTED`. Monitoring is not restarted.
- Monitoring is a self-rescheduling `setTimeout` (default 3000 ms, `monitoringTimeout`), not `setInterval`, so checks never overlap. Each timer is `unref`'d. Each tick logs `Monitoring connection` at debug level, does nothing while `connectable.connected` is true or a connect is pending, and otherwise logs `Connection lost` and reconnects. There is no backoff and no retry limit.
- The manager trusts `connectable.connected` for health; its own `state` is only corrected on a failed check. The facades' own `connect`/`disconnect` are no-ops when already in the target state.

Gotchas when changing the state machine:

- A parallel caller receives the connectable's raw promise, so it sees a connect rejection that the first caller does not.
- `disconnect()` is refused unless `CONNECTED`. After a failed connect, or during a reconnect, it cannot stop monitoring, which then keeps retrying in the background.
- `disconnect()` during a tick that is awaiting a reconnect clears the already-fired timer, but the tick then reschedules itself, so monitoring resumes.
- `ConnectionManager.ts` imports the `Logger` type from `../../logging/core/dist/index.js` instead of `@theshelf/logging`.

## Tests (`test`)

- `mocks/Connectable.mock.ts`: `ConnectableMock(connectDelay, disconnectDelay)` with `fail()` (drops the connection and makes connect/disconnect throw), `restore()` and a `sleep(ms)` helper.
- `fixtures/connectionManagers.fixture.ts`: `MANAGERS.forConnect`, `forDisconnect` (already connected) and `forMonitoring` (10 ms monitoring timeout).
- `fixtures/logger.fixture.ts`: a `Logger` with a logging `MemoryDriver`, imported from `logging/core/dist`, so build the logging core first. The spec clears it before each test.
- Assertions check exact log messages, log order and log counts. Adding or rewording a log line breaks them, and the monitoring test relies on real timers (`sleep(25)`, `sleep(42)`) against the 10 ms timeout and 30 ms connect delay.

## Working here

```bash
npm run review -w packages/connection
npm run test -w packages/connection
```

When the API or configuration changes, update `README.md`.
