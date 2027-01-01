# Notification

Specifics of the notification concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

## Core (`core/src`)

- Drivers are **stateless**: the application stores subscriptions and passes one to every `sendNotification`. Do not add storage or a subscription registry to a driver.
- A `Notification` field must mean the same on every platform, since every driver maps it to its own format. Web push has no fields of its own, so a field there is only a convention with the application's service worker.
- `subscription` and `options` are `unknown` in the `Driver` interface. Each driver narrows and checks them itself; keep format-specific checks, such as those for a `PushSubscription`, out of the core.

## Driver differences

| | Memory | Web Push |
|---|---|---|
| `subscription` | Any value, recorded as is | Must be a `PushSubscription` with an `https:` endpoint and keys |
| `notification` | Recorded as is, including extra fields | Sends only `title`, `body`, `targetUrl` and `data`, as JSON |
| `options` | Any value, recorded as is | Only `TTL`, `urgency` and `topic` |
| `connect` | Always succeeds | Checks `vapidDetails` first |

## Web Push driver (`drivers/webpush/src`)

- Never call `setVapidDetails`: it is global to the `web-push` module, so the last driver instance would win. Every send passes `vapidDetails` from the configuration.
- `validateOptions` allows only message options. Never add an infrastructure or VAPID key to its list: options may come from a tenant, and must not change where or how a request is sent.
- `connect` sets the connected flag only after `validateVapidDetails` passes, so a failed `connect` leaves the driver disconnected and a retry checks again.
- `timeout` (default 10 seconds) is a socket idle timeout, not a limit on the whole request.
- The payload is built before the `try`, so `data` that `JSON.stringify` cannot handle (a `BigInt`, a cycle) throws a plain `TypeError`, not a core error.
- `@types/web-push` is a regular dependency: `web-push` v4 ships no types, and the exported types are built from its `RequestOptions`. Do not move it to `devDependencies`.
- Use named imports from `web-push`. v4 has no default export, but the v3 types accept one, so a default import compiles and then fails on load.

## Security rules

- Never log the driver configuration (it holds the VAPID private key), subscriptions (endpoint and encryption keys), notifications or options. `NotificationService` logs no identifiers when sending.
- Keep the subscription check before every send: the endpoint comes from a client, and without the check the server can be made to post to internal hosts.
- Core error messages never hold an endpoint or VAPID subject, but their `cause` (the `web-push` error) can.

## Tests

- The memory driver records every send; the core tests assert on `notifications` through the `driver` export of the fixtures.
- The memory driver throws `NotConnected` by itself too, so the core test for a disconnected service does not prove the facade's own check.
- The web push tests cover only the checks and the error translation in `src/utils/`. Nothing sends a request, so nothing proves that the payload, options and configuration reach a push service.
