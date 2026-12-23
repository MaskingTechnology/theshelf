# HTTP

Specifics of the http concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

Both drivers live in the core (`core/src/drivers`); there are no driver packages.

## Core (`core/src`)

- `Http` is not connectable, so do not wire it into the `connection` package.
- Responses are not inspected: a 4xx/5xx is returned as a normal `Response`. Only requests that get no response reject.
- `Http` prepares the body for every driver: strings, `FormData`, `URLSearchParams`, `Blob`, `ArrayBuffer`, typed arrays and `ReadableStream` are passed on unchanged, everything else goes through `JSON.stringify`. Drivers receive a `RequestBody` or `undefined`, and must not serialize it again.
- `Http` sets `Content-Type: application/json` when it serialized the body itself, unless the caller passed a content type in any casing. The caller's content type wins, so another JSON type works with a plain object. The caller's headers object is not changed, but the driver then receives lowercase header names. For all other bodies the caller's headers are passed on unchanged.
- All operations take a `URL` object, not a string. An invalid URL therefore fails in the caller's code, at `new URL()`.
- `Http` refuses a URL with a username or password with `CredentialsNotAllowed`, before calling the driver. The error does not contain the URL, because errors are logged.
- `HttpError` is only thrown through its subclasses `CredentialsNotAllowed` and `RequestFailed`. `Http` does not wrap errors of the driver.
- An invalid header is a `RequestFailed` too. `Http` throws it itself for bodies it serializes, because it parses the headers there. Other errors in `Http`, such as the `TypeError` for a circular body, pass through unchanged.
- `RequestFailed` has an optional `code`, which is also in its message (`Request failed: ECONNREFUSED`). The driver determines the code, so codes are specific to the driver, and another driver can use other codes for the same failure. The error itself knows nothing about a driver.
- `Http` passes the `URL` object itself to the logger, at debug and error level. The logger decides which parts are printed, so never convert the URL to a string for logging. Never log headers or bodies, since they carry credentials and payload data.

## Fetch driver

- The body is passed to `fetch` as received. `duplex: 'half'` is set only for a `ReadableStream`, because `fetch` requires it there.
- The driver adds no `Content-Type`. Without one, `fetch` sets it for strings (`text/plain`), `URLSearchParams`, `FormData` and a `Blob` with a type. For `FormData` it includes the boundary, so callers must not pass one.
- Every rejection of `fetch` becomes a `RequestFailed` with the original error as `cause`. The driver takes the `code` from the `cause` of the `fetch` error, if there is one. Never add the original message to the `RequestFailed`: `fetch` repeats an invalid header value there, and errors are logged.
- There is no timeout, abort signal, retry or base URL.

## Mapped driver

- Returns stored responses instead of doing requests, and ignores body and headers. An unmapped request returns a `404` with body `Not mapped`.
- `head` returns the status and headers of the mapped or `404` response without the body, like `fetch` does. `getMapping` still returns the response with its body.
- Mappings match on method and the `href` of the `URL`, so on the normalized URL including query string and fragment.
- Every request returns a `clone()` of the stored `Response`. Cloning fails when its body was read before `setMapping`.
