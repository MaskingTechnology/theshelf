# Events

Specifics of the events concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- A topic groups events; the name selects the handlers within it.
- Handler errors never reach the publisher. Drivers catch them and call the `ErrorHandler` given to `connect`, which only logs. Keep that contract in new drivers.
- `EventBroker` logs topic and name, never `data`.
- Unlike the other cores, this one uses `@theshelf/logging` without declaring it as a peer dependency.

## Driver differences

| | Memory | Kafka |
|---|---|---|
| `connect` | Sets a flag | Sets a flag; no broker contact until the first publish or subscribe |
| Delivery | `publish` emits synchronously and resolves without awaiting handlers | Through the broker. Messages and handlers of a topic run one at a time |
| Fan-out | Every subscription in the process | Instances sharing a `groupId` split the messages, so only one of them handles each |
| History | None | A new consumer group replays the topic from `earliest` |
| Data | By reference, any value | JSON. Publishing `undefined` throws |
| Same handler subscribed twice | Both fire; `unsubscribe` removes the last, and the other can never be removed | Both fire; each `unsubscribe` removes one |
| Reconnect after `disconnect` | Works | Publishing fails: the producer is created once, in the constructor, and cannot reopen |

## Memory driver

`clear()` and `disconnect()` reset the emitters but not the internal handler map.

## Kafka driver (`drivers/kafka/src`)

- There is one consumer, with its own group (`${groupId}.${topic}`), per topic. It is created on the first `subscribe` and closed when its last handler is unsubscribed.
- The consumer map holds creation promises so that concurrent subscribes share one consumer. A failed creation stays cached as a rejected promise.
- The message key is the event name, so events with the same name land on the same partition.
- Offsets are committed even when a handler fails, and messages without a handler are dropped.
- Only handler errors reach the `ErrorHandler`. A stream error becomes an unhandled rejection.

## Tests

- `createSubscription` does not await `subscribe`. This works only because the memory driver registers synchronously.
- The error and unsubscribe tests assert exact log messages and counts. Rewording a log line in `EventBroker` breaks them.
