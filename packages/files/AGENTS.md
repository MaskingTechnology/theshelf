# AGENTS.md

Guidance for agents working in the **files** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to file storage.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/files` | `FileStore` facade, `Driver` interface, errors, in-memory driver |
| `drivers/s3` | `@theshelf/files-driver-s3` | S3-compatible driver built on `@aws-sdk/client-s3` |

The core peers on `@theshelf/logging`. The S3 driver peers on the core and has `@aws-sdk/client-s3` as its only runtime dependency.

Only the core has tests. They run against the in-memory driver. Note that the core's own `review` script also runs the tests (build + lint + test).

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Changing it is a breaking change for every driver, so update the S3 driver in the same change.
- `FileStore.ts`: delegates to the driver and wraps each call with debug/error logging through an optional `Logger`. Follow the same try/log/rethrow shape when adding operations.
  - `connect`/`disconnect` are no-ops when already in the target state.
  - `hasFile`, `writeFile`, `readFile` and `deleteFile` throw `NotConnected` without a connection.
  - Paths are passed to the driver untouched. There is no normalization, so `a/b.txt` and `/a/b.txt` are different files in both drivers.
- `errors/`: everything extends `FileStoreError`, which sets `name` to the subclass name. Drivers throw the core's errors (`FileNotFound`, `NotConnected`, `FileStoreError`) rather than defining their own.
- `drivers/Memory.ts`: exported as `MemoryDriver`, intended for tests. Besides the interface it exposes `clear()` and a `files` getter (the backing `Map`); both throw `NotConnected` when disconnected.

## S3 driver (`drivers/s3/src`)

- `S3.ts` is exported as `S3Driver`, configured with `{ clientConfig: S3ClientConfig, bucketName }`.
- `connect` creates the client, lists all buckets and **creates the bucket** if it is not there. The credentials therefore need list-buckets and create-bucket rights, not just object access. Any failure destroys the client and is rethrown as `FileStoreError('File store connection failed: ...')`, keeping only the original message.
- `disconnect` destroys the client. Called directly while not connected it throws `NotConnected` (the facade never does this).
- Only the SDK's `NotFound` and `NoSuchKey` errors are mapped to `FileNotFound`. All other SDK errors (permissions, network) are rethrown as-is, so they are **not** `FileStoreError` instances.
- `hasFile` uses `HeadObject` and returns `false` on `FileNotFound`; any other error propagates.
- `writeFile` sends no `ContentType` or other metadata, only the bytes.

## Driver behaviour

The two drivers do not behave identically. Do not let tests written against the memory driver imply guarantees S3 does not give.

| | Memory | S3 |
|---|---|---|
| `deleteFile` on a missing file | Throws `FileNotFound` | **Succeeds silently** (`DeleteObject` does not report missing keys) |
| Storage | Stores the `Buffer` by reference; `readFile` returns that same instance, so mutating it changes the stored file | Copies bytes; `readFile` returns a new `Buffer` |
| `disconnect` | Clears all files | Keeps files (bucket is remote) |
| Unexpected errors | Only `FileNotFound` / `NotConnected` | Raw AWS SDK errors |

## Logging rule

`FileStore` logs paths, never file contents. Keep it that way when adding or changing operations.

## Tests (`core/test`)

- `fixtures/fileStore.fixture.ts` creates one module-level `FileStore` with a `MemoryDriver`, connected once in `beforeAll`. `SEEDS.withFile()` only (re)writes `hello.txt` before each test; it does **not** clear the driver, so files written by one test (such as `goodbye.txt`) remain for the next. Call `driver.clear()` in a seed if a test needs an empty store.
- `fixtures/values.fixture.ts` holds file names and contents, `fixtures/files.fixture.ts` the matching `Buffer`s. Add new test data there rather than inlining it.
- Because the memory driver stores buffers by reference, the shared `FILES` buffers become the stored files. Never mutate a buffer returned by `readFile` in a test.

## Working here

```bash
npm run review -w packages/files/core
npm run test -w packages/files/core
npm run review -w packages/files/drivers/s3
```

Build the core before the driver, since the driver type-checks against the core's `dist/`. The root `npm run review` handles this order.

When the API or configuration changes, update `core/README.md` or `drivers/s3/README.md`. The concern-level `README.md` lists the packages.
