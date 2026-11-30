
# Event Broker core | The Shelf

This package contains the publication / subscription model. It uses an interchangeable driver system for performing the actual operations. An in-memory driver is included.

## Installation

```bash
npm install @theshelf/events
```

## How to use

The basic set up looks like this.

```ts
import EventBroker, { MemoryDriver } from '@theshelf/events';

const driver = new MemoryDriver();
const eventBroker = new EventBroker(driver);

// Perform operations with the eventBroker instance
```

## Operations

```ts
import type { Publication, Subscription } from '@theshelf/events';

// Open connection
await eventBroker.connect();

// Close connection
await eventBroker.disconnect();

// Subscribe to an event
const subscription: Subscription = { topic: 'post', name: 'updated', handler: async (data: { postId: string }) => { ... } };
await eventBroker.subscribe(subscription);

// Publish an event
const publication: Publication = { topic: 'post', name: 'updated', data: { postId: '123' } };
await eventBroker.publish(publication);

// Unsubscribe from an event
await eventBroker.unsubscribe(subscription);
```

## Types

The publication has the following structure.

```ts
type Publication<T> = {
    topic: string;
    name: string;
    data: T;
}
```

The subscription has the following structure.

```ts
type Subscription<T> = {
    topic: string;
    name: string;
    handler: EventHandler<T>;
}
```

Where the event handler performs an operation on the data of the publication. Handlers must return a Promise, so make them `async`.

```ts
type EventHandler<T> = (data: T) => Promise<void>;
```

## Drivers

### Memory

In-memory event broker (suited for testing). It doesn't have any configuration options, but has an additional operation.

```ts
// Clear the memory
driver.clear();
```
