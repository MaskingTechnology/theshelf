# AGENTS.md

Guidance for agents working in the **http** concern. Read the root [AGENTS.md](../../AGENTS.md) first; this file only adds what is specific to http.

## Packages

| Path | Published as | Purpose |
|---|---|---|
| `core` | `@theshelf/http` | `Http` facade, `Driver` interface, `HttpMethods` constants, `HttpError`, built-in `FetchDriver` and `MappedDriver` |

There are no separate driver packages: both drivers live in the core. The core peers on `@theshelf/logging` and has no runtime dependencies (it uses the global `fetch` and `Response`).

The package has no tests and no `test` script.

## Core (`core/src`)

- `definitions/interfaces.ts`: the `Driver` interface. Every method returns a standard `Response`; there is no custom response model. Changing it means updating both built-in drivers.
- `definitions/constants.ts`: `HttpMethods` (uppercase `GET` to `HEAD`) and the derived `HttpMethod` type. There is no `OPTIONS`.
- `Http.ts`: delegates to the driver and wraps each call with debug/error logging through an optional `Logger`, scoped as `Http` then the driver name. Follow the same try/log/rethrow shape when adding operations.
  - Unlike most cores, it is **not connectable**: there is no `connect`/`disconnect`/`connected`, no connection state and no `NotConnected` error. Do not wire it into the `connection` package.
  - It does not inspect responses. A 4xx/5xx is returned as a normal `Response`, not thrown; only network-level failures from the driver reject.
- `errors/HttpError.ts`: exported base error, but nothing in the package throws it.
- `index.ts`: the facade is the default export; drivers are exported as `FetchDriver` and `MappedDriver` (the classes are named `Fetch` and `Mapped`, which is also what `name` returns).

## Driver behaviour

| | Fetch | Mapped |
|---|---|---|
| Request | Global `fetch` with the given method and headers | No request; looks up a stored response |
| Body (`post`/`put`/`patch`) | Always `JSON.stringify(body)` | Ignored |
| Headers | Passed through as-is | Ignored |
| Unknown target | Whatever the server returns | `404` response with body `Not mapped` (never throws) |

Fetch driver details:

- The body is always JSON-encoded, even if it is already a string (it gets quoted), a `FormData`, `Blob` or `URLSearchParams` (they serialize to `{}`). `undefined` results in no body.
- No `Content-Type` is added. Callers must pass `Content-Type: application/json` themselves.
- No timeout, abort signal, retry or base URL support.

Mapped driver details:

- Mappings are keyed on `METHOD url` with the URL matched as an exact string: no normalization of query string order, trailing slashes or host casing.
- `getMapping` (and therefore every request) returns a `clone()` of the stored `Response`, so the same mapping can be read repeatedly. Do not read the body of a `Response` before passing it to `setMapping`, or cloning it fails.
- Extra operations: `setMapping`, `getMapping`, `removeMapping` and `clear`. The README calls the last one `clearMappings`; the code is `clear`.

## Logging rule

`Http` logs the method and URL, never headers or bodies, since those carry credentials (`Authorization`, cookies) and payload data. Keep it that way. Be aware URLs are logged in full, including query strings.

## Working here

```bash
npm run review -w packages/http/core
```

When the API or configuration changes, update `core/README.md`. The concern-level `README.md` lists the packages.
