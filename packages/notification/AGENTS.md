# AGENTS.md

Guidance for agents working in the **notification** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to notification.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/notification` | `NotificationService` facade, `Driver` interface, errors, in-memory driver |
| `drivers/webpush` | `@theshelf/notification-driver-webpush` | Web Push driver built on `web-push` |

The core peers on `@theshelf/logging`. The Web Push driver peers on the core and has `web-push` (v4, pure ESM) as its only runtime dependency, with `@types/web-push` (v3) as a dev dependency.

Only the core has tests. They run against the in-memory driver. The core's `review` script also runs the tests; the driver's does not.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Changing it is a breaking change for every driver, so update the Web Push driver in the same change. There is no `types.ts`: subscriptions are typed `unknown` in the interface and each driver narrows the type itself.
- `NotificationService.ts`: delegates to the driver and wraps each call with debug/error logging through an optional `Logger`. Follow the same try/log/rethrow shape when adding operations.
  - `connect`/`disconnect` are no-ops when already in the target state.
  - `subscribe`, `unsubscribe` and `sendNotification` throw `NotConnected` without a connection.
  - `subscriptions` returns a shallow copy of the driver's map. It does not check the connection itself; both drivers throw `NotConnected` from their getter.
  - The third argument of `sendNotification` is called `body` everywhere: interface, facade, both drivers and the sent payload (`{ title, body }`).
- `errors/`: everything extends `NotificationError`. Drivers throw `NotConnected` and `SubscriptionNotFound` from the core rather than defining their own.
- `drivers/Memory.ts`: exported as `MemoryDriver`, intended for tests. It ignores the `subscription` argument and stores the sent notifications (`{ title, body }[]`) per recipient instead. `clear()` is an extra, non-interface operation used by the test fixtures.

## Driver behaviour

| | Memory | Web Push |
|---|---|---|
| Map value | Array of sent notifications | The `PushSubscription` passed to `subscribe` (not validated) |
| `subscribe` on an existing recipient | Replaces it and resets the notification list | Replaces the subscription |
| `sendNotification` | Appends `{ title, body }` to the recipient's list | Sends `JSON.stringify({ title, body })` to the push service |
| Push service answers `410 Gone` | n/a | Deletes the subscription, then rethrows the error |
| `disconnect` | Clears all subscriptions | Discards the subscription map |
| `connected` | Internal flag | Subscription map is defined |

Both drivers keep subscriptions **in process memory only**. Nothing is persisted, so after a restart or `disconnect` the application must subscribe its recipients again, and recipients are not shared between processes.

Web Push driver details (`drivers/webpush/src/WebPush.ts`, exported as `WebPushDriver`):

- `connect` creates the map and then calls `setVapidDetails`, which validates the keys and subject. That setting is module-global in `web-push`, so several driver instances with different VAPID configurations overwrite each other; the last `connect` wins. Passing `vapidDetails` per `sendNotification` call would avoid this.
- Only status `410` removes a subscription. Other failures (including `404`) leave it in place and are rethrown as the library's `WebPushError`.
- `web-push` v4 only has named exports, while `@types/web-push` v3 makes TypeScript accept a default import. Use named imports (`import { sendNotification, setVapidDetails } from 'web-push'`); a default import compiles but fails when the module is loaded.

## Security and logging rules

- The VAPID private key is a secret. Never log the driver configuration.
- `NotificationService` logs recipient ids only, never subscription objects (they hold the push endpoint and the client's encryption keys), titles or message bodies. Keep it that way when adding or changing operations.

## Tests (`core/test`)

- `fixtures/notificationService.fixture.ts` creates one module-level `NotificationService` with a `MemoryDriver`. `SEEDS.withRecipient()` clears the driver and subscribes `VALUES.RECIPIENTS.FIRST` before each test. The service is connected once in `beforeAll`, because `clear()` throws `NotConnected` otherwise.
- `fixtures/values.fixture.ts` holds recipient ids and notification content. Add new test data there rather than inlining it.
- The send test reads the recipient's notification array from `subscriptions` before sending and asserts on it afterwards. This works only because the facade's copy is shallow and the memory driver stores arrays by reference.

## Working here

```bash
npm run review -w packages/notification/core
npm run test -w packages/notification/core
npm run review -w packages/notification/drivers/webpush
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/webpush/README.md`. The concern-level `README.md` lists the packages.
