# Notification

Specifics of the notification concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

## Core (`core/src`)

- Drivers are stateless: the application stores subscriptions and passes one to every `sendNotification`. Keeping them in the driver lost them on every restart and did not share them between instances.
- Subscriptions are `unknown` in the `Driver` interface; each driver narrows and checks the type itself. The `PushSubscription` checks live in the web push driver, not the core, because a driver for native apps (FCM or APNs device tokens) takes a different kind of subscription.
- `sendNotification` takes a `Notification` object (`{ title, body, data? }`, exported as a type from the core) instead of separate arguments, so fields can be added without changing the `Driver` interface again. `data` is `unknown`, must be JSON serializable, and is passed on unchanged and never logged.
- `sendNotification` takes optional `options`, also `unknown`, that the facade passes on unchanged and never logs. Each driver validates them itself. They are per send, so an application with several tenants can use different options for each with one driver; the driver configuration (infrastructure) is shared.

## Driver differences

| | Memory | Web Push |
|---|---|---|
| `subscription` argument | Any value, recorded as is | A `PushSubscription`, checked before every send (see below) |
| `options` argument | Any value, recorded as is | Only `TTL`, `urgency` and `topic`, checked before every send (see below) |
| `notification` argument | Recorded as is, including fields other than `title`, `body` and `data` | Only `title`, `body` and `data` are sent; other fields are dropped |
| `sendNotification` | Appends `{ subscription, notification, options }` to `notifications` | Sends `{ title, body, data }` as JSON to the push service (`data` left out when undefined) |

## Web Push driver (`drivers/webpush/src`)

- The configuration uses the names of `web-push`'s `RequestOptions`: `vapidDetails`, `timeout`, `proxy` and `agent` (plus the driver's own `allowedHosts`). These are infrastructure, shared by all sends.
- `vapidDetails` belongs to the configuration, not the per-send options, although `web-push` accepts it per request: this keeps the private key out of options that may come from a tenant, and out of the validation and logging of options. All tenants of one driver share the same VAPID keys; an application that needs keys per tenant creates a driver per tenant.
- `connect` validates `vapidDetails` with `web-push`'s `getVapidHeaders` and throws the core's `InvalidConfiguration` on an invalid subject or key, with the `web-push` error as `cause` (its message can hold the subject). The driver then stays disconnected, so a retry calls `connect` again.
- Never call `setVapidDetails`: it is global to the `web-push` module, so with several driver instances the last one would win. Every send passes `vapidDetails` from the configuration instead.
- Every send validates `options` in `src/utils/validateOptions.ts` (tested directly): only `TTL` (a finite number of at least 0), `urgency` (`very-low`, `low`, `normal`, `high`) and `topic` (1 to 32 base64url characters) are allowed. Any other key, including the infrastructure, VAPID and legacy `web-push` options such as `headers` and `gcmAPIKey`, throws the core's `InvalidOptions` without a request, so options from a tenant cannot change where or how a request is sent. The valid options are merged with the configuration for the send.
- Every send first checks the subscription: the endpoint must be an `https:` URL and `keys.p256dh` and `keys.auth` must be present, otherwise it throws the core's `InvalidSubscription` without a request. The optional `allowedHosts` also restricts the endpoint host (`*.example.com` matches subdomains only). This keeps a user-supplied endpoint from making the server send requests to internal hosts. The checks live in `src/utils/`, are not exported from the package, and are tested directly in `test/`.
- Every send passes `timeout` (default 10 seconds) to `web-push`, which otherwise sets none and waits forever on a push service that never answers. It is a socket idle timeout, not a limit on the whole request: a service that keeps sending data slowly is not cut off.
- A `404 Not Found` or `410 Gone` from the push service means that the subscription is no longer valid: it expired, or the user revoked permission or unsubscribed. Push services differ in which of the two they return, and `web-push` documents both as an invalid subscription, so the driver throws the core's `SubscriptionExpired` for both. The application must delete the subscription, stop sending to it and wait for the client to subscribe again; otherwise every later send fails the same way. The driver removes nothing, because it stores no subscriptions.
- Every other failure of the request (other status codes, timeouts, network errors) becomes the core's `NotificationNotSent`. Both errors keep the `web-push` error as `cause`, so the application never needs to import `web-push`. Their messages hold no endpoint, but the `cause` (a `WebPushError`) does. The translation lives in `src/utils/translateSendError.ts` and is tested directly.
- `@types/web-push` is a regular dependency, not a devDependency: `web-push` v4 ships no types, and the exported configuration and options types import `RequestOptions` from it, so applications need it to compile against the driver's declarations.
- Use named imports from `web-push`. v4 has no default export, but the v3 types accept one, so a default import compiles and then fails on load.

## Security rules

- The VAPID private key is a secret. Never log the driver configuration.
- `NotificationService` logs no identifiers when sending. Never log subscriptions (they hold the push endpoint and encryption keys), options, titles, bodies or data.

## Tests

The memory driver records what is sent; the tests assert on its `notifications` through the `driver` export of the fixtures.

The web push driver tests only the subscription, options and VAPID checks and the error translation in `src/utils/`, without a network request or a push service. Nothing tests the actual send, or that the payload, options and configuration reach the push service.
