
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

The configuration holds the infrastructure that all sends share. Its fields are named after the `RequestOptions` of `web-push`.

```ts
import type { WebPushConfiguration } from '@theshelf/notification-driver-webpush';

type WebPushConfiguration = {
    vapidDetails: { subject: string; publicKey: string; privateKey: string };
    timeout?: number; // Socket timeout in milliseconds, defaults to 10000
    proxy?: string | HttpsProxyAgentOptions; // Proxy for the requests to the push service
    agent?: https.Agent; // Ignored when proxy is set
    allowedHosts?: string[]; // Push service hosts that endpoints may point to
};
```

`connect` checks the VAPID details: the `subject` must be an `https:` or `mailto:` URL and the keys must be valid URL safe base64 keys. Otherwise it throws an `InvalidConfiguration` error (from the core package) with the `web-push` error as `cause`, and the driver stays disconnected. The VAPID details are passed with every send, so several driver instances in one process can each use their own keys.

A send rejects when the push service stays silent for longer than `timeout`, so a stalled push service cannot keep it pending forever.

## Options

The options of a single send. All are optional and named after the `RequestOptions` of `web-push`.

```ts
import type { WebPushOptions } from '@theshelf/notification-driver-webpush';

type WebPushOptions = {
    TTL?: number; // Seconds the push service keeps the notification for an offline device, at least 0; defaults to four weeks
    urgency?: 'very-low' | 'low' | 'normal' | 'high'; // Defaults to normal
    topic?: string; // Replaces an undelivered notification with the same topic; at most 32 URL safe base64 characters
};

const options: WebPushOptions = { TTL: 3600, urgency: 'high' };

await notificationService.sendNotification(pushSubscription, { title, body }, options);
```

The driver throws an `InvalidOptions` error (from the core package) without making a request when the options are not an object, a value is not valid, or they hold any other key. Infrastructure, VAPID and other `web-push` options are only taken from the configuration, so options that come from a tenant cannot change where or how the request is sent.

Options are given per send, so an application that serves several tenants uses one driver and passes the options of the tenant on every send. All tenants share the configuration, including the VAPID details.

## Subscriptions

The driver does not store subscriptions. Pass the `PushSubscription` that the browser sent to the application on every send:

```ts
await notificationService.sendNotification(pushSubscription, { title, body });
```

## Payload

The driver sends the title, body, target URL and data of the notification as the JSON string `{"title":"...","body":"...","targetUrl":"...","data":...}`. The `targetUrl` and `data` are left out when they are not given. When `data` cannot be serialized (a `BigInt` or a circular structure), the driver throws an `InvalidNotification` error (from the core package) without making a request. Other fields of the notification object are not sent.

```ts
await notificationService.sendNotification(pushSubscription, { title, body, targetUrl: '/messages/1', data: { messageId: 1 } });
```

Web push has no field of its own for these: the service worker of the application parses the payload, shows the notification itself, and opens the `targetUrl` when the user clicks the notification:

```js
self.addEventListener('push', (event) =>
{
    const { title, body, targetUrl, data } = event.data.json();

    event.waitUntil(self.registration.showNotification(title, { body, data: { targetUrl, data } }));
});

self.addEventListener('notificationclick', (event) =>
{
    event.notification.close();

    const { targetUrl } = event.notification.data;

    if (targetUrl === undefined) return;

    event.waitUntil(self.clients.openWindow(targetUrl));
});
```

Push services limit the size of the payload (about 4 kB after encryption), so keep `data` small, for example an identifier instead of a whole record.

## Subscription checks

A subscription comes from the browser, so it is outside input. Before every send, the driver checks it and throws an `InvalidSubscription` error (from the core package) without making a request when:

- the `endpoint` is not an `https:` URL;
- `keys.p256dh` or `keys.auth` is missing or empty;
- `allowedHosts` is configured and the host of the `endpoint` is not in it.

Without these checks, a user could register an endpoint on an internal host and make the server send requests to it. Without `allowedHosts`, only the first two checks apply. An entry `*.example.com` matches any subdomain of `example.com`, but not `example.com` itself; other entries must match the host exactly.

An example list of the common push services:

```ts
const driver = new WebPushDriver({
    vapidDetails,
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
