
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
};
```

A send rejects when the push service stays silent for longer than `timeout`, so a stalled push service cannot keep it pending forever.

## Subscriptions

The driver does not store subscriptions. Pass the `PushSubscription` that the browser sent to the application on every send:

```ts
await notificationService.sendNotification(pushSubscription, title, body);
```
