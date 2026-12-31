
# Notification web push driver | The Shelf

This package contains the driver implementation for the [web push protocol](https://datatracker.ietf.org/doc/html/draft-ietf-webpush-protocol). This driver can be used by the [core package](../../core/README.md) for performing the actual operations.

## Installation

```bash
npm install @theshelf/notification @theshelf/notification-driver-webpush
```

## How to use

The basic set up looks like this.

```ts
import NotificationService from '@theshelf/notification';
import { WebPushDriver } from '@theshelf/notification-driver-webpush';

const driver = new WebPushDriver( /* Configuration */);
const notificationService = new NotificationService(driver);

// Perform operations with the notificationService instance
```

## Configuration

```ts
type WebPushConfiguration = {
    subject: string; // VAPID details
    publicKey: string;
    privateKey: string;
    timeout?: number; // Socket timeout in milliseconds, defaults to 10000
    allowedHosts?: string[]; // Push service hosts that endpoints may point to
};
```

A send rejects when the push service stays silent for longer than `timeout`, so a stalled push service cannot keep it pending forever.

## Subscriptions

The driver does not store subscriptions. Pass the `PushSubscription` that the browser sent to the application on every send:

```ts
await notificationService.sendNotification(pushSubscription, title, body);
```

## Subscription checks

A subscription comes from the browser, so it is outside input. Before every send, the driver checks it and throws an `InvalidSubscription` error (from the core package) without making a request when:

- the `endpoint` is not an `https:` URL;
- `keys.p256dh` or `keys.auth` is missing or empty;
- `allowedHosts` is configured and the host of the `endpoint` is not in it.

Without these checks, a user could register an endpoint on an internal host and make the server send requests to it. Without `allowedHosts`, only the first two checks apply. An entry `*.example.com` matches any subdomain of `example.com`, but not `example.com` itself; other entries must match the host exactly.

An example list of the common push services:

```ts
const driver = new WebPushDriver({
    subject, publicKey, privateKey,
    allowedHosts: [
        'fcm.googleapis.com',                // Chrome, Edge and other Chromium browsers
        'updates.push.services.mozilla.com', // Firefox
        '*.push.apple.com',                  // Safari
        '*.notify.windows.com'               // Legacy Edge
    ]
});
```

Check this list against the endpoints that the browsers of your users actually send, as push services can change their hosts.

## Errors

A send that fails after the checks throws an error from the core package, with the `web-push` error as `cause`:

- `SubscriptionExpired` when the push service answers `404 Not Found` or `410 Gone`. Delete the stored subscription.
- `NotificationNotSent` for any other failure, such as another status code, a timeout or a network error.
