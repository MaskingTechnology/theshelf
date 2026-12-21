# Notification

Specifics of the notification concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Subscriptions are `unknown` in the `Driver` interface; each driver narrows the type itself.
- The `subscriptions` getter returns a shallow copy of the driver's map. The facade does not check the connection there, so drivers must throw `NotConnected` from their own getter.

## Driver differences

Both drivers keep subscriptions **in process memory only**. After a restart or `disconnect` the application must subscribe its recipients again.

| | Memory | Web Push |
|---|---|---|
| Value in `subscriptions` | Array of sent notifications; the `subscription` argument is ignored | The `PushSubscription` passed to `subscribe`, not validated |
| `subscribe` on an existing recipient | Resets the notification list | Replaces the subscription |
| `sendNotification` | Appends `{ title, body }` to the list | Sends `{ title, body }` as JSON to the push service |

## Web Push driver (`drivers/webpush/src`)

- `setVapidDetails` is global to the `web-push` module. With several driver instances, the VAPID configuration of the last `connect` wins.
- Only a `410` response removes the subscription. Every failure, including `410`, is rethrown as-is, so it is not a `NotificationError`.
- Use named imports from `web-push`. v4 has no default export, but the v3 types accept one, so a default import compiles and then fails on load.

## Security rules

- The VAPID private key is a secret. Never log the driver configuration.
- `NotificationService` logs recipient ids only. Never log subscriptions (they hold the push endpoint and encryption keys), titles or bodies.

## Tests

The send test reads the recipient's array from `subscriptions` before sending and asserts on it afterwards. This works only because the copy is shallow and the memory driver keeps its arrays by reference.
