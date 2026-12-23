# HTTP

Specifics of the http concern. Shared conventions are in the root [AGENTS.md](../../AGENTS.md). Read [ARCHITECTURE.md](./ARCHITECTURE.md) before changing the structure, model or flows.

Both drivers live in the core (`core/src/drivers`); there are no driver packages.

## Core (`core/src`)

- `Http` is not connectable, so do not wire it into the `connection` package.
- Only a request that is refused or gets no response rejects. A 3xx, 4xx or 5xx is returned as a normal `Response`.
- Drivers receive a prepared body and must not serialize it again. New body types that need no serialization go in both `RequestBody` and `isRequestBody` in `createRequest.ts`.
- `Http` adds `Content-Type: application/json` only when it serialized the body and the caller passed no content type in any casing. The driver then receives lowercase header names; otherwise it receives the caller's headers unchanged.
- A body that `Http` serializes is refused when the caller's content type is not a JSON type (`application/json`, `text/json` or a `+json` suffix). For native bodies, including a string with JSON, the content type is **not** checked.
- A driver must stop and reject when `request.signal` is aborted. `Http` does not stop waiting by itself, so a driver that ignores the signal never times out.
- A `timeout` from 2147483648 up to 4294967295 is **not** refused, but Node.js then uses 1 ms.
- Do not add a default timeout or a redirect setting to `Http` or a driver. Both are deliberately chosen per request.
- The `'error'` redirect mode of `fetch` is deliberately left out, because `'manual'` covers it.
- `RequestFailed` codes come from the driver, except `TIMEOUT`, which `Http` sets. Keep knowledge of a driver out of the error class.

## Driver differences

The memory driver must behave the same as the fetch driver, except for these accepted differences:

| | Memory | Fetch |
|---|---|---|
| Failed requests | Never rejects | `RequestFailed` |
| Body, headers and signal | Ignored, so a request never times out and a `ReadableStream` can be sent twice | Used; sending a `ReadableStream` twice rejects |
| Redirects | Never followed, whatever the `redirect` option is. Map the final response instead | Followed, unless `redirect` is `'manual'` |
| URL fragment | Part of the mapping | Never sent |
| `response.url` and `redirected` | Empty and `false` | Set by `fetch` |
| Response headers | Can be changed | Immutable |

## Memory driver

- An unmapped request returns a `404` with body `Not mapped`.
- `head` returns the mapped or `404` response without its body. The stored mapping keeps the body.
- Keep both `clone()` calls: the one in `addMapping` protects the mapping when the caller reads the original, the one per request keeps it readable for the next.
- Read the responses in a test that sends many requests to one mapping. After somewhere between 1,000 and 2,000 unread responses, reading the next one can hang or overflow the stack, because every `clone()` nests the stream deeper.
- `addMapping` throws a `TypeError` for a response whose body was already read.
- `mappings` returns the stored `Map` itself, keyed by method and URL (`GET https://example.com/`). Reading a body in it makes that mapping unusable, so `clone()` it first.

## Fetch driver

- Set `duplex: 'half'` for a `ReadableStream`, because `fetch` requires it.
- Never set a `Content-Type` in the driver. `fetch` does so for native bodies, and adds the boundary for `FormData`.
- The signal also covers reading the response body. When it expires then, reading rejects with the original `TimeoutError`, outside `Http`.
- Following a redirect to another origin drops `Authorization` and `Cookie`, but sends other headers, such as `X-API-Key`. The body is sent too, except for a `POST` with a 301 or 302, and a `POST`, `PUT` or `PATCH` with a 303.

## Security rules

- Never log headers or bodies.
- Pass the `URL` object itself to the logger. The logger decides which parts are printed, so never convert it to a string for logging.
- Never put the message of a cause in a `RequestFailed`. `fetch` repeats invalid header values and URLs there, and errors are logged. The logger does not print the `cause`.
- Keep `validateUrl` before the call to the driver, and the URL out of its messages. The error of `fetch` contains the whole URL, including credentials.
