# HTTP architecture

How the http concern is built and why. Behaviour, driver differences and rules are in [AGENTS.md](./AGENTS.md), the shared core + drivers pattern is in the root [AGENTS.md](../../AGENTS.md).

## Purpose

- Sends HTTP requests to other systems, with one operation per method: `get`, `post`, `put`, `patch`, `delete` and `head`.
- Returns the standard `Response` for every answer, whatever its status.
- Leaves the interpretation of the status and body, retries and base URLs to the application.
- Leaves the actual transport, including following redirects, to the driver.

## Context

```mermaid
flowchart LR
    subgraph consumers[Consumers]
        APP[Application]
    end

    subgraph concern[HTTP]
        H[Http]
        FD[FetchDriver]
        MD[MemoryDriver]
    end

    subgraph dependencies[Dependencies]
        LOG["Logger<br/>@theshelf/logging"]
        F["fetch<br/>Node.js"]
        EXT[(External service)]
    end

    APP -->|injects driver| H
    APP -->|adds mappings| MD
    H --> FD
    H --> MD
    H -->|logs to| LOG
    FD --> F
    F --> EXT
```

- **Consumers**: applications outside this repository. No other package here uses this concern.
- **No client library**: `FetchDriver` uses the `fetch` of Node.js, so the package has no regular dependencies.
- **Not connectable**: requests are independent, so there is no connection for `ConnectionManager` to manage.

## Structure

```mermaid
flowchart TB
    subgraph src["core/src"]
        H[Http]
    end

    subgraph utils["core/src/utils"]
        CR[createRequest]
        VU[validateUrl]
        VH[validateHeaders]
        VR[validateRedirect]
        VJ[validateJsonContentType]
    end

    subgraph definitions["core/src/definitions"]
        D[[Driver]]
        PR[[PreparedRequest]]
    end

    subgraph drivers["core/src/drivers"]
        FD[FetchDriver]
        MD[MemoryDriver]
    end

    subgraph errors["core/src/errors"]
        RF[RequestFailed]
        HE[HttpError]
    end

    H --> VU
    H --> VH
    H --> VR
    H --> CR
    CR --> VJ
    H --> D
    CR -.->|returns| PR
    D -.->|receives| PR
    FD -.->|implements| D
    MD -.->|implements| D
    H -.->|throws| RF
    utils -.->|throws| RF
    FD -.->|throws| RF
    RF -->|extends| HE
```

| Component | Location | Responsibility |
| --- | --- | --- |
| `Http` | `core/src/Http.ts` | Facade: validates, prepares, limits the time and logs every request |
| `createRequest` | `core/src/utils/createRequest.ts` | Creates the `PreparedRequest`, with a body that a driver can send and a matching content type |
| Validations | `core/src/utils/validate*.ts` | One function per check: the URL, the headers, the redirect mode, and the content type of a JSON body |
| `Driver` | `core/src/definitions/interfaces.ts` | Contract of a driver: one method per operation, taking a `URL` and a `PreparedRequest` |
| `FetchDriver` | `core/src/drivers/Fetch.ts` | Sends requests with `fetch`, and translates its errors |
| `MemoryDriver` | `core/src/drivers/Memory.ts` | Returns mapped responses, for tests |
| Errors | `core/src/errors/` | `HttpError` as base, `RequestFailed` for a request that is refused or gets no response |

- **`Http`** does everything that must be the same for every driver: checking the URL, headers, redirect mode and timeout, serializing the body, and recognizing an expired timeout.
- **The functions in `core/src/utils`** are internal, and not exported by the package.
- **A driver** only sends what it receives, and translates the failures of its own technology.

## Model

```mermaid
classDiagram
    class RequestOptions {
        headers
        timeout
        redirect
    }

    class PreparedRequest {
        body
        headers
        signal
        redirect
    }

    class RequestBody {
        <<union>>
    }

    class RedirectMode {
        <<union>>
    }

    PreparedRequest o-- RequestBody
    RequestOptions --> RedirectMode
    PreparedRequest --> RedirectMode
```

- **`RequestOptions`** is what a caller passes. The body is a separate argument of `post`, `put` and `patch`.
- **`PreparedRequest`** is what a driver receives. The `timeout` has become a `signal`, and the body a `RequestBody` or `undefined`.
- **`RequestBody`** is the set of body types that are sent without serialization.
- All fields of both types are optional. Without a `timeout` there is no `signal`, and no time limit.

## Flows

### Sending a request (`Http`)

All six operations follow this flow. Only `post`, `put` and `patch` have a body.

```mermaid
sequenceDiagram
    participant APP as Application
    participant H as Http
    participant CR as createRequest
    participant FD as FetchDriver
    participant F as fetch

    APP->>H: post(url, body, options)
    H->>H: validate URL, headers and redirect mode
    H->>H: create signal from timeout
    H->>CR: createRequest(body, headers, signal, redirect)
    CR-->>H: PreparedRequest
    H->>FD: post(url, request)
    FD->>F: fetch(url, options)
    alt answered
        F-->>FD: Response
        FD-->>H: Response
        H-->>APP: Response
    else failed
        F-->>FD: error
        FD-->>H: RequestFailed
        H-->>APP: RequestFailed
    end
```

- **Order**: the driver is only called when everything before it succeeded, so an invalid request is never sent.
- **Start of the timeout**: the signal starts counting before the body is serialized, so that time counts too.
- **End of the timeout**: with `FetchDriver`, the signal stays active while the application reads the response body.
- **`MemoryDriver`**: looks up the response by method and URL, and ignores the `PreparedRequest`.

### Preparing the body (`createRequest`)

```mermaid
flowchart TD
    B{"undefined or RequestBody?"}
    J["JSON.stringify"]
    U{"result undefined?"}
    C{"content type given?"}
    A["add application/json"]
    V{"JSON content type?"}
    E[RequestFailed]
    S[body and headers unchanged]
    N[no body, headers unchanged]
    R[JSON body with headers]

    B -->|yes| S
    B -->|no| J
    J --> U
    U -->|yes| N
    U -->|no| C
    C -->|yes| V
    V -->|yes| R
    V -.->|no, throws| E
    C -->|no| A
    A --> R
```

- `JSON.stringify` gives `undefined` for functions and symbols, which are therefore sent as no body.
- For native bodies, the driver or `fetch` determines the content type, such as the boundary of `FormData`.

## Key patterns

### Prepared request

- `Http` passes one object to the driver, and `FetchDriver` hands it to `fetch` as a whole.
- An option that `fetch` knows by the same name needs a change in the types and in `Http`, but not in `FetchDriver`.

### Signal as the timeout contract

- `Http` creates the signal and the driver only has to obey it, so every driver supports timeouts without its own timer.
- Drivers reject in their own way, so `Http` recognizes a timeout by its aborted signal, not by the error.

### Mapped responses (`MemoryDriver`)

- A response body can be read only once. The driver therefore clones the response when it is mapped and again for every request.

### Error handling

- **`Http`** throws `RequestFailed` without a `code` for a URL that is not `http(s)` or has credentials, invalid headers, an unknown redirect mode, a content type that does not match a JSON body and an invalid timeout, with the reason as `cause`.
- **`Http`** throws `RequestFailed` with the code `TIMEOUT` when a driver rejects after the signal expired. Other driver errors pass through unchanged.
- **`FetchDriver`** turns every rejection of `fetch` into a `RequestFailed`, with the code of the underlying failure if there is one.
- **`MemoryDriver`** never rejects a request. A request without a mapping gives a `404`.
- **Unchanged**: serialization errors, such as the `TypeError` for a circular object, and errors while reading a response body.
- **Not an error**: a response with a 3xx, 4xx or 5xx status.

## Testing approach

- Each function in `core/src/utils` has its own spec. `http.spec.ts` only checks that every operation uses them.
- `http.spec.ts` tests the facade with `MemoryDriver`, and with `FetchDriver` where a request has to fail, time out or redirect.
- `fetch.spec.ts` replaces the global `fetch` by a stub that builds a real `Request`, so it checks what would be sent.
- The stubs imitate the errors, timeouts and redirects of `fetch`. They cannot prove how the real `fetch` or a real server behaves.

## Design decisions

- **Both drivers in the core**: `fetch` is part of Node.js, so a separate package would not keep a client library out of the core.
- **Preparation in `Http`**: bodies and headers are handled once, so all drivers behave the same and stay small.
- **`URL` objects only**: an invalid URL fails in the code of the caller, and `Http` can check for credentials without parsing.
- **No credentials in URLs**: `fetch` refuses them with an error that repeats the URL. `Http` refuses them first, so the password does not end up in that error.
- **Only `http(s)` URLs**: `fetch` also supports schemes such as `data:`, but the concern is about HTTP, and this way all drivers accept the same URLs.
- **Content type checked for serialized bodies only**: `Http` knows that such a body is JSON. The content of a native body is up to the caller.
- **One error with a code**: there are too many possible failures for a class each, and they change with Node.js. The codes are therefore specific to the driver.
- **`TIMEOUT` set by `Http`**: the exception to driver-specific codes, because `Http` owns the signal and knows the reason.
- **No default timeout**: the caller decides per request. A request without one can wait forever.
- **Redirects followed by default**: existing calls keep working, but custom headers can reach another host. `redirect: 'manual'` prevents that per request.
- **Responses only in `MemoryDriver`**: simulating failures is the task of a mock, not of a memory driver.
