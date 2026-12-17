# Files

Specifics of the files concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

## Core (`core/src`)

- Paths go to the driver untouched, so `a/b.txt` and `/a/b.txt` are different files in both drivers.
- `FileStore` logs paths, never file contents.

## Driver differences

| | Memory | S3 |
|---|---|---|
| `deleteFile` on a missing file | Throws `FileNotFound` | **Succeeds silently** |
| Storage | `Buffer` by reference: `readFile` returns the stored instance, so mutating it changes the file | Bytes are copied |
| `disconnect` | Clears all files | Keeps files |

## S3 driver (`drivers/s3/src`)

- `connect` lists all buckets and **creates the bucket** when it is missing, so the credentials need rights for both.
- Connect failures become a `FileStoreError` that keeps only the original message.
- Only the SDK's `NotFound` and `NoSuchKey` are mapped to `FileNotFound`. Other SDK errors (permissions, network) are rethrown as-is, so they are **not** `FileStoreError` instances.
- `writeFile` sends only the bytes: no `ContentType` or other metadata.

## Tests

- `SEEDS.withFile()` rewrites `hello.txt` but does **not** clear the driver, so files written by one test remain for the next. Call `driver.clear()` in a seed when a test needs an empty store.
- The shared `FILES` buffers become the stored files. Never mutate a buffer returned by `readFile`.
