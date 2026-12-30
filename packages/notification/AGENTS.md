# Notification

Specifics of the notification concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Drivers are stateless: the application stores subscriptions and passes one to every `sendNotification`. Keeping them in the driver lost them on every restart and did not share them between instances.
- Subscriptions are `unknown` in the `Driver` interface; each driver narrows the type itself.

## Driver differences

| | Memory | Web Push |
|---|---|---|
| `subscription` argument | Any value, recorded as is | A `PushSubscription`, not validated |
| `sendNotification` | Appends `{ subscription, title, body }` to `notifications` | Sends `{ title, body }` as JSON to the push service |

## Web Push driver (`drivers/webpush/src`)

- `connect` validates the VAPID details through `setVapidDetails` and throws on an invalid subject or key. The driver then stays disconnected, so a retry calls `connect` again.
- `setVapidDetails` is global to the `web-push` module. With several driver instances, the VAPID configuration of the last `connect` wins.
- Every failure, including a `410` for an expired subscription, is rethrown as-is, so it is not a `NotificationError`. Removing an expired subscription is up to the application.
- Use named imports from `web-push`. v4 has no default export, but the v3 types accept one, so a default import compiles and then fails on load.

## Security rules

- The VAPID private key is a secret. Never log the driver configuration.
- `NotificationService` logs no identifiers when sending. Never log subscriptions (they hold the push endpoint and encryption keys), titles or bodies.

## Tests

The memory driver records what is sent; the tests assert on its `notifications` through the `driver` export of the fixtures.
