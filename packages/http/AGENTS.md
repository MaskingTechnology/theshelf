# HTTP

Specifics of the http concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

Both drivers live in the core (`core/src/drivers`); there are no driver packages.

## Core (`core/src`)

- `Http` is not connectable, so do not wire it into the `connection` package.
- Responses are not inspected: a 4xx/5xx is returned as a normal `Response`. Only network-level failures reject.
- `Http` prepares the body for every driver: strings, `FormData`, `URLSearchParams`, `Blob`, `ArrayBuffer`, typed arrays and `ReadableStream` are passed on unchanged, everything else goes through `JSON.stringify`. Drivers receive a `RequestBody` or `undefined`, and must not serialize it again.
- `HttpError` is exported but never thrown.
- `Http` logs the method and the full URL, including the query string. Never log headers or bodies, since they carry credentials and payload data.

## Fetch driver

- The body is passed to `fetch` as received. `duplex: 'half'` is set only for a `ReadableStream`, because `fetch` requires it there.
- The driver adds no `Content-Type`; callers pass it themselves. For `FormData`, `fetch` sets it, including the boundary, so callers must not pass one.
- There is no timeout, abort signal, retry or base URL.

## Mapped driver

- Returns stored responses instead of doing requests, and ignores body and headers. An unmapped request returns a `404` with body `Not mapped`.
- Mappings match on method and exact URL string, without normalization.
- Every request returns a `clone()` of the stored `Response`. Cloning fails when its body was read before `setMapping`.
