# Notification architecture

How the notification concern is built and why. Behaviour, driver differences and rules are in [AGENTS.md](./AGENTS.md), the shared core + drivers pattern is in the root [AGENTS.md](../../AGENTS.md).

## Purpose

- Sends a notification (a title, a body, an optional target URL and optional data) to one subscription of a client, such as a browser.
- Translates every failure of a send into an error of the core, so the application can tell an expired subscription from a failed send.
- Leaves storing subscriptions to the application: the facade and the drivers keep no state besides the connection.
- Leaves the shape of a subscription and of the send options to the driver; the core passes both on as `unknown`.

## Context

```mermaid
flowchart LR
    subgraph consumers[Consumers]
        APP[Application]
        CM["ConnectionManager<br/>@theshelf/connection"]
    end

    subgraph concern[Notification]
        NS[NotificationService]
        MD[MemoryDriver]
        WPD[WebPushDriver]
    end

    subgraph dependencies[Dependencies]
        LOG["Logger<br/>@theshelf/logging"]
        WP["web-push"]
        PS[("Push services<br/>FCM, Mozilla, Apple, Windows")]
    end

    APP -->|injects driver| NS
    APP -->|passes subscriptions| NS
    CM -.->|connects| NS
    NS --> MD
    NS --> WPD
    NS -->|logs to| LOG
    WPD --> WP
    WP -->|HTTPS| PS
```

- **Application**: stores the subscriptions that its clients send, for example with the database concern, and passes one to every `sendNotification`.
- **`ConnectionManager`**: can manage `NotificationService`, which is connectable. The facade satisfies `Connectable` structurally, so there is no import between them.
- **No consumers in this repository**: only the web push driver depends on the core.
- **`web-push`**: encrypts the payload, signs the request with VAPID and posts it to the push service of the browser that created the subscription.

## Structure

```mermaid
flowchart TB
    subgraph core["core"]
        NS[NotificationService]
        D[[Driver]]
        N[[Notification]]
        MD[MemoryDriver]
        E[Errors]
    end

    subgraph webpush["drivers/webpush"]
        WPD[WebPushDriver]
        T[["WebPushConfiguration<br/>WebPushOptions"]]
        U["utils<br/>validate*, isAllowedHost,<br/>createPayload, translateSendError"]
    end

    NS --> D
    NS -.->|throws| E
    D -.->|receives| N
    MD -.->|implements| D
    WPD -.->|implements| D
    WPD --> T
    WPD --> U
    U -.->|throws| E
```

| Component | Location | Responsibility |
| --- | --- | --- |
| `NotificationService` | `core/src/NotificationService.ts` | Facade: checks the connection, delegates the send and logs without identifiers |
| `Driver` | `core/src/definitions/interfaces.ts` | Contract: `connect`, `disconnect` and `sendNotification(subscription, notification, options?)` |
| `Notification` | `core/src/definitions/types.ts` | What is sent: `title`, `body`, and optional `targetUrl` and `data` |
| `MemoryDriver` | `core/src/drivers/Memory.ts` | Records every send in `notifications`, for tests |
| `WebPushDriver` | `drivers/webpush/src/WebPush.ts` | Checks the input, builds the payload and sends it with `web-push` |
| Checks | `drivers/webpush/src/utils/validate*.ts`, `isAllowedHost.ts` | Check the VAPID details, the subscription and the options |
| `createPayload` | `drivers/webpush/src/utils/createPayload.ts` | Turns the known fields of a notification into the JSON payload |
| `translateSendError` | `drivers/webpush/src/utils/translateSendError.ts` | Turns a failure of `web-push` into a core error |
| Errors | `core/src/errors/` | `NotificationError` as base; `NotConnected`, `InvalidConfiguration`, `InvalidSubscription`, `InvalidOptions`, `InvalidNotification`, `SubscriptionExpired`, `NotificationNotSent` |

- **The facade** only checks the connection. It does not look inside the subscription, notification or options.
- **A driver** narrows and checks the subscription and the options itself, and throws the core's errors.
- **The functions in `drivers/webpush/src/utils`** are internal: the package exports only `WebPushDriver` and its configuration and options types.
- **The core exports errors it never throws itself**, so that every driver can throw the same ones.

## Model

```mermaid
classDiagram
    class Notification~TData~ {
        title: string
        body: string
        targetUrl?: string
        data?: TData
    }

    class WebPushConfiguration {
        vapidDetails: VapidDetails
        timeout?: number
        proxy?
        agent?
        allowedHosts?: string[]
    }

    class VapidDetails {
        subject: string
        publicKey: string
        privateKey: string
    }

    class WebPushOptions {
        TTL?: number
        urgency?
        topic?: string
    }

    class PushSubscription {
        endpoint: string
        keys
    }

    WebPushConfiguration *-- VapidDetails
```

- **Configuration versus options**: the configuration is infrastructure, given once to the driver and shared by all sends. The options belong to a single send and may differ per tenant.
- **Names from `web-push`**: `WebPushConfiguration`, `VapidDetails` and `WebPushOptions` are picked from its `RequestOptions`, so users of `web-push` recognize them.
- **`PushSubscription`**: the W3C Push API object that the browser creates; the application stores it as it is. Its `endpoint` is a URL of the push service, and its `keys` (`p256dh`, `auth`) encrypt the payload.
- **`Notification`**: read-only. `TData` (default `Record<string, unknown>`) types `data` for the caller; the `Driver` interface takes `Notification<unknown>`.
- **`targetUrl` and `data`**: `data` must be JSON serializable. The web push driver sends `{ title, body, targetUrl, data }` as the payload and drops other fields; the service worker of the application gives them meaning.

## Flows

### Send (`WebPushDriver`)

```mermaid
sequenceDiagram
    participant APP as Application
    participant NS as NotificationService
    participant WPD as WebPushDriver
    participant WP as web-push
    participant PS as Push service

    APP->>NS: sendNotification(subscription, notification, options)
    NS->>NS: check connection
    NS->>WPD: sendNotification(...)
    WPD->>WPD: validateSubscription, validateOptions, createPayload
    WPD->>WP: sendNotification(subscription, payload, options + configuration)
    WP->>PS: POST endpoint (encrypted, VAPID signed)
    PS-->>WP: 2xx, or an error status
    WP-->>WPD: result or WebPushError
    WPD-->>NS: resolves, or throws translateSendError(error)
    NS-->>APP: resolves, or logs and rethrows
```

- **Checks before the request**: an invalid subscription, option or `data` throws `InvalidSubscription`, `InvalidOptions` or `InvalidNotification` without any network traffic.
- **Merge order**: the options go first and the configuration last, but the checks already reject every key besides `TTL`, `urgency` and `topic`.
- **Timeout**: every send passes `timeout` (default 10 seconds), a socket idle timeout.
- **Memory driver**: appends `{ subscription, notification, options }` to `notifications` and never fails once connected.

### Connect (`WebPushDriver`)

- `connect` checks the VAPID details with `getVapidHeaders` and only then marks the driver connected. An invalid subject or key throws `InvalidConfiguration`, and the driver stays disconnected, so a retry checks again.
- `disconnect` only clears the flag: there is no connection or resource to release.

## Key patterns

### Stateless drivers

- The drivers keep no subscriptions and no per-recipient state. The application stores the subscriptions and decides whom to send to.
- An expired subscription is reported, not removed: the application deletes it after `SubscriptionExpired`.

### Checks as internal utilities (`drivers/webpush/src/utils`)

- Every check, and `createPayload`, is a small function that throws a core error, and is tested directly, without a network request.
- `validateSubscription` combines `validateEndpoint` (an `https:` URL, optionally limited by `allowedHosts` through `isAllowedHost`) and `validateKeys`.

### Error handling

- **Facade**: throws `NotConnected` before delegating; logs and rethrows every error of the driver unchanged.
- **`connect`**: `InvalidConfiguration`, with the `web-push` error as `cause`.
- **Before a send**: `InvalidSubscription` and `InvalidOptions`, with the failing field or option key in the message but never a value such as the endpoint, and `InvalidNotification` with the serialization error as `cause`.
- **During a send**: `translateSendError` maps a `WebPushError` with status `404` or `410` to `SubscriptionExpired`, and every other failure to `NotificationNotSent`, both with the original error as `cause`.

## Testing approach

- **Core**: the facade is tested against `MemoryDriver`, with separate service instances for the connection tests and for a service that is never connected.
- **Web push driver**: has its own tests, but only for the functions in `src/utils/`. They prove the checks, the payload and the error translation.
- **Not proven**: that the payload, options and configuration reach a push service, and that a real push service answers as expected. Nothing sends a request.

## Design decisions

- **The application stores subscriptions**: subscriptions kept in the driver were lost on every restart and not shared between instances of the application.
- **Subscriptions and options are `unknown` in the core**: each driver checks its own format, so a driver for native apps (FCM or APNs device tokens) stays possible.
- **`vapidDetails` in the configuration, never `setVapidDetails`**: `setVapidDetails` is global to the `web-push` module, so several driver instances would share the last keys. Keeping the keys out of the options also keeps them away from tenants; keys per tenant need a driver per tenant.
- **Only `TTL`, `urgency` and `topic` as options**: options may come from a tenant, so they must not change where or how a request is sent.
- **Subscription checks before every send**: the endpoint comes from a client, and without the checks the server could be made to post to internal hosts.
- **`404` and `410` both mean expired**: push services differ in which of the two they return, and `web-push` documents both as an invalid subscription.
- **A notification object instead of separate arguments**: fields can be added later without changing the `Driver` interface.
- **Only fields that mean the same on every platform**: `targetUrl` maps to web push, FCM and APNs alike. A collapse key overlaps with the `topic` option of web push, "silent" means no sound in browsers but no notification at all on APNs, and actions need categories registered in advance on APNs, so those are left out until a driver needs them.
- **`@types/web-push` as a regular dependency**: `web-push` v4 ships no types, and the exported types of the driver are built from its `RequestOptions`.
