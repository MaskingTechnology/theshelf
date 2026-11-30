# AGENTS.md

Guidance for agents working in the **events** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to events.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/events` | `EventBroker` facade, `Driver` interface, event types, errors, in-memory driver |
| `drivers/kafka` | `@theshelf/events-driver-kafka` | Kafka driver built on `@platformatic/kafka` |

The core imports `Logger` from `@theshelf/logging` (type only, plus the test fixtures) but, unlike other cores, does not declare it as a peer dependency. The Kafka driver peers on the core and has `@platformatic/kafka` as its only runtime dependency.

Only the core has tests. They run against the in-memory driver. The core's `review` script also runs the tests.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. `connect` receives an `ErrorHandler`. Changing the interface is a breaking change, so update the Kafka driver in the same change.
- `definitions/types.ts`: `Event` (`topic` + `name`), `Publication<T>` (`data` is **required**, despite the README showing `data?`) and `Subscription<T>` (`handler` must return a `Promise`). A topic groups events; the name selects the handlers within it.
- `EventBroker.ts`: delegates to the driver with the usual try/log/rethrow shape through an optional `Logger`.
  - `connect`/`disconnect` are no-ops when already in the target state.
  - `publish`, `subscribe` and `unsubscribe` throw `NotConnected` without a connection.
  - Handler errors never reach the publisher. Drivers catch them and call the `ErrorHandler` given to `connect`, which only logs. Keep that contract in new drivers.
- `errors/`: everything extends `EventBrokerError`. `NotConnected` is the only concrete error.
- `drivers/Memory.ts`: exported as `MemoryDriver`, intended for tests. One `EventEmitter` per topic; each subscription is wrapped in a handler, and the wrapper is tracked per `(topic, name)` so `unsubscribe` can find it by the original `handler` reference.

## Driver behaviour

| | Memory | Kafka |
|---|---|---|
| `connect` | Sets a flag | Sets a flag only; no broker contact until the first publish/subscribe |
| Delivery | Synchronous `emit` to every in-process subscriber; `publish` resolves without awaiting handlers | Through the broker. Per topic, messages and handlers are processed sequentially (`await` each) |
| Fan-out | Every subscription in the process | One consumer group per topic (`${groupId}.${topic}`); instances sharing `groupId` split the messages, so only one instance handles each |
| Unsubscribed / unknown name | Dropped | Consumed, auto-committed and dropped |
| History | None | A new group starts from `earliest` and replays the topic |
| Data | Passed by reference, any value | JSON. `undefined` data makes `Buffer.from(JSON.stringify(undefined))` throw on publish |
| Same handler subscribed twice | Both wrappers fire; the handler map keeps only the last, so `unsubscribe` removes one and the other can never be removed | Pushed twice; each `unsubscribe` removes one |
| `disconnect` | Clears emitters (all subscriptions) | Closes all consumers and the producer |
| Reconnect after `disconnect` | Works | The producer is created once in the constructor and a closed `@platformatic/kafka` client never reopens, so publishing fails |

Memory driver details:

- `clear()` is an extra, non-interface operation used by the test fixtures. It, `publish`, `subscribe` and `unsubscribe` go through the `emitters` getter, which throws `NotConnected` when disconnected.
- `clear()` and `disconnect()` reset the emitters but not the internal handler map.

Kafka driver details (`drivers/kafka/src`):

- `Kafka.ts` (exported as `KafkaDriver`) lazily creates one `Consumer` per topic on first `subscribe` and closes it when its last handler is unsubscribed. The map stores the creation promise before it resolves, so concurrent subscribes share one consumer, but a failed creation stays cached as a rejected promise.
- `Producer.ts`: idempotent producer; the message key is the event `name`, so all events with the same name land on the same partition.
- `Consumer.ts`: `autocommit: true`, offsets committed regardless of handler failure. Only handler errors reach the `ErrorHandler`; a stream error rejects the internal listener promise unhandled.
- `autocreateTopics` is optional and defaults to `false` (the README lists it as required).

## Logging rule

`EventBroker` logs topic and name, never `data`. Event payloads can hold user data, so keep it that way.

## Tests (`core/test`)

- `fixtures/eventBroker.fixture.ts` creates one module-level `EventBroker` with a `MemoryDriver` and a memory logger. `SEEDS.empty()` clears the driver before each test.
- `createSubscription` returns a promise resolving with the received data. It does not await `subscribe`; this only works because the memory driver registers synchronously.
- Error and unsubscribe tests assert on the exact log messages and count from `logDriver`. Changing a log message in `EventBroker` breaks them.
- Add events and payloads to `events.fixture.ts` and `publications.fixture.ts` rather than inlining them.

## Working here

```bash
npm run review -w packages/events/core
npm run test -w packages/events/core
npm run review -w packages/events/drivers/kafka
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/kafka/README.md`. The concern-level `README.md` lists the packages.
