
# Notification core | The Shelf

This package contains the core implementation for the notification system.

## Installation

```bash
npm install @theshelf/notification
```

## How to use

The basic set up looks like this.

```ts
import NotificationService, { MemoryDriver } from '@theshelf/notification';

const driver = new MemoryDriver();
const notificationService = new NotificationService(driver);

// Perform operations with the notificationService instance
```

## Storing subscriptions

The service and its drivers do not store subscriptions. The application keeps them, for example with the database concern, and passes the subscription of the recipient on every send. This way they survive a restart and are shared between instances of the application.

## Operations

```ts
// Open connection
await notificationService.connect();

// Close connection
await notificationService.disconnect();

// Check the connection state
const connected: boolean = notificationService.connected;

// Send a notification to a subscription
// The subscription is driver specific (for example a PushSubscription from the browser)
// A driver that checks it throws InvalidSubscription when it is not valid
await notificationService.sendNotification(subscription, { title, body });

// Send a notification with a URL to open when the user clicks it
await notificationService.sendNotification(subscription, { title, body, targetUrl: '/messages/1' });

// Send a notification with data for the client
await notificationService.sendNotification(subscription, { title, body, data: { messageId: 1 } });

// Send a notification with driver specific options (for example a TTL), see the driver for the allowed options
// A driver that checks them throws InvalidOptions when they are not valid
await notificationService.sendNotification(subscription, notification, options);
```

A notification is an object, so it can get more fields later without changing the signature.

```ts
import type { Notification } from '@theshelf/notification';

type Notification<TData = Record<string, unknown>> = {
    readonly title: string;
    readonly body: string;
    readonly targetUrl?: string; // URL to open when the user clicks the notification
    readonly data?: TData; // Must be JSON serializable
};
```

`TData` types the `data` for the caller, for example `Notification<{ messageId: number }>`; the drivers receive it as `unknown`. The notification is passed to the driver unchanged and is never logged.

The `options` are passed to the driver unchanged and are never logged. Because they are given per send, an application that serves several tenants can use different options for each of them with one driver.

## Errors

All errors extend `NotificationError`. A failed connect throws `InvalidConfiguration` when the driver rejects its configuration, with the original error as `cause`. A failed send throws one of these:

- `NotConnected`: the service is not connected.
- `InvalidSubscription`: the driver rejected the subscription before sending.
- `InvalidOptions`: the driver rejected the options before sending.
- `InvalidNotification`: the driver could not turn the notification into its own format, for example because the `data` cannot be serialized. It keeps the original error as `cause`.
- `SubscriptionExpired`: the subscription is no longer valid, because it expired or the user revoked permission or unsubscribed. Delete the stored subscription and stop sending to it; the client has to subscribe again.
- `NotificationNotSent`: any other failure, such as a rejection by the push service, a timeout or a network error. It may be temporary.

`SubscriptionExpired` and `NotificationNotSent` keep the original error of the driver as `cause`.

```ts
import { SubscriptionExpired } from '@theshelf/notification';

try
{
    await notificationService.sendNotification(subscription, notification);
}
catch (error)
{
    if (error instanceof SubscriptionExpired)
    {
        // Delete the stored subscription
    }
}
```

## Drivers

There is one driver included in this package. Other drivers are available in separate packages.

### Memory

This driver is a non-persistent in-memory implementation (suitable for testing purposes). Instead of sending notifications, it records them, with any options as they were given. It doesn't have any configuration options, but has additional operations.

```ts
// Get a copy of the sent notifications, as { subscription, notification, options } objects
const notifications = driver.notifications;

// Clear the sent notifications
driver.clear();
```
