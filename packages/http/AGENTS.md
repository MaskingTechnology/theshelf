# HTTP

Specifics of the http concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

Both drivers live in the core (`core/src/drivers`); there are no driver packages.

## Core (`core/src`)

- `Http` is not connectable, so do not wire it into the `connection` package.
- Responses are not inspected: a 4xx/5xx is returned as a normal `Response`. Only network-level failures reject.
- `HttpError` is exported but never thrown.
- `Http` logs the method and the full URL, including the query string. Never log headers or bodies, since they carry credentials and payload data.

## Fetch driver

- The body is always passed through `JSON.stringify`: a string gets quoted, and a `FormData`, `Blob` or `URLSearchParams` becomes `{}`.
- No `Content-Type` is added; callers pass it themselves.
- There is no timeout, abort signal, retry or base URL.

## Mapped driver

- Returns stored responses instead of doing requests, and ignores body and headers. An unmapped request returns a `404` with body `Not mapped`.
- Mappings match on method and exact URL string, without normalization.
- Every request returns a `clone()` of the stored `Response`. Cloning fails when its body was read before `setMapping`.
