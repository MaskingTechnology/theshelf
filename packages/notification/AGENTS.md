# Notification

Specifics of the notification concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Drivers are stateless: the application stores subscriptions and passes one to every `sendNotification`. Keeping them in the driver lost them on every restart and did not share them between instances.
- Subscriptions are `unknown` in the `Driver` interface; each driver narrows the type itself.

## Driver differences

| | Memory | Web Push |
|---|---|---|
| `subscription` argument | Any value, recorded as is | A `PushSubscription`, checked before every send (see below) |
| `sendNotification` | Appends `{ subscription, title, body }` to `notifications` | Sends `{ title, body }` as JSON to the push service |

## Web Push driver (`drivers/webpush/src`)

- `connect` validates the VAPID details through `setVapidDetails` and throws on an invalid subject or key. The driver then stays disconnected, so a retry calls `connect` again.
- `setVapidDetails` is global to the `web-push` module. With several driver instances, the VAPID configuration of the last `connect` wins.
- Every send first checks the subscription: the endpoint must be an `https:` URL and `keys.p256dh` and `keys.auth` must be present, otherwise it throws the core's `InvalidSubscription` without a request. The optional `allowedHosts` also restricts the endpoint host (`*.example.com` matches subdomains only). This keeps a user-supplied endpoint from making the server send requests to internal hosts. The checks live in `src/utils/`, are not exported from the package, and are tested directly in `test/`.
- Every send passes `timeout` (default 10 seconds) to `web-push`, which otherwise sets none and waits forever on a push service that never answers. It is a socket idle timeout, not a limit on the whole request: a service that keeps sending data slowly is not cut off.
- A `404 Not Found` or `410 Gone` from the push service means that the subscription is no longer valid: it expired, or the user revoked permission or unsubscribed. Push services differ in which of the two they return, and `web-push` documents both as an invalid subscription, so the driver throws the core's `SubscriptionExpired` for both. The application must delete the subscription, stop sending to it and wait for the client to subscribe again; otherwise every later send fails the same way. The driver removes nothing, because it stores no subscriptions.
- Every other failure of the request (other status codes, timeouts, network errors) becomes the core's `NotificationNotSent`. Both errors keep the `web-push` error as `cause`, so the application never needs to import `web-push`. Their messages hold no endpoint, but the `cause` (a `WebPushError`) does. The translation lives in `src/utils/translateSendError.ts` and is tested directly.
- Use named imports from `web-push`. v4 has no default export, but the v3 types accept one, so a default import compiles and then fails on load.

## Security rules

- The VAPID private key is a secret. Never log the driver configuration.
- `NotificationService` logs no identifiers when sending. Never log subscriptions (they hold the push endpoint and encryption keys), titles or bodies.

## Tests

The memory driver records what is sent; the tests assert on its `notifications` through the `driver` export of the fixtures.

The web push driver tests only the subscription checks and the error translation in `src/utils/`, without a network request or a push service. Nothing tests the actual send.
