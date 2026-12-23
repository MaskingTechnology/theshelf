# HTTP

Specifics of the http concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md).

Both drivers live in the core (`core/src/drivers`); there are no driver packages.

## Core (`core/src`)

- `Http` is not connectable, so do not wire it into the `connection` package.
- Responses are not inspected: a 4xx/5xx is returned as a normal `Response`. Only requests that get no response reject.
- `Http` prepares the body for every driver: strings, `FormData`, `URLSearchParams`, `Blob`, `ArrayBuffer`, typed arrays and `ReadableStream` are passed on unchanged, everything else goes through `JSON.stringify`. Drivers receive a `RequestBody` or `undefined`, and must not serialize it again.
- `Http` sets `Content-Type: application/json` when it serialized the body itself, unless the caller passed a content type in any casing. The caller's content type wins, so another JSON type works with a plain object. The caller's headers object is not changed, but the driver then receives lowercase header names. For all other bodies the caller's headers are passed on unchanged.
- All operations take a `URL` object, not a string. An invalid URL therefore fails in the caller's code, at `new URL()`.
- `Http` refuses a URL with a username or password with a `RequestFailed` without a code, before calling the driver. The reason is in the `cause`, which the logger does not print. Neither error contains the URL, because errors are logged.
- `HttpError` is only thrown through its subclass `RequestFailed`. `Http` does not wrap errors of the driver.
- `Http` refuses invalid headers for every operation with a `RequestFailed` without a code, before calling the driver, so all drivers behave the same. Other errors in `Http`, such as the `TypeError` for a circular body, pass through unchanged.
- `RequestFailed` has an optional `code`, which is also in its message (`Request failed: ECONNREFUSED`). The driver determines the code, so codes are specific to the driver, and another driver can use other codes for the same failure. The error itself knows nothing about a driver.
- `Http` passes the `URL` object itself to the logger, at debug and error level. The logger decides which parts are printed, so never convert the URL to a string for logging. Never log headers or bodies, since they carry credentials and payload data.

## Fetch driver

- The body is passed to `fetch` as received. `duplex: 'half'` is set only for a `ReadableStream`, because `fetch` requires it there.
- The driver adds no `Content-Type`. Without one, `fetch` sets it for strings (`text/plain`), `URLSearchParams`, `FormData` and a `Blob` with a type. For `FormData` it includes the boundary, so callers must not pass one.
- Every rejection of `fetch` becomes a `RequestFailed` with the original error as `cause`. The driver takes the `code` from the `cause` of the `fetch` error, if there is one. Never add the original message to the `RequestFailed`: `fetch` repeats an invalid header value there, and errors are logged.
- There is no timeout, abort signal, retry or base URL.

## Memory driver

The in-memory variant of the fetch driver, for tests. It must behave the same as the fetch driver, except for the differences below.

- Returns stored responses instead of doing requests. An unmapped request returns a `404` with body `Not mapped`.
- A mapping is always a `Response`. The driver never rejects a request, so it cannot simulate a failed one.
- `head` returns the status and headers of the mapped or `404` response without the body, like `fetch` does. The stored mapping keeps its body.
- Mappings match on method and the normalized URL, including the query string and the fragment.
- `addMapping` stores a `clone()` of the response, and every request returns a new one. Adding a mapping for the same method and URL replaces the previous one. A response whose body was already read is refused by `addMapping` with a `TypeError`.
- `mappings` returns the stored `Map` itself, keyed by method and URL (`GET https://example.com/`). Reading the body of a response in it makes that mapping unusable, so `clone()` it first.

Accepted differences with the fetch driver:

- The body and headers are ignored. A `ReadableStream` is not read, so sending the same one twice works here, while the fetch driver rejects.
- URLs that differ only in their fragment are different mappings, while `fetch` never sends the fragment.
- Redirects are not followed: a mapped 3xx response is returned as it is. Map the final response instead.
- `response.url` is empty and `response.redirected` is `false`.
- The headers of a response can be changed, while those of `fetch` are immutable.
- Every URL scheme is accepted, while the fetch driver rejects the ones that `fetch` does not support.
