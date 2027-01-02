
# HTTP core | The Shelf

This package contains the definition of the http clients.

## Installation

```bash
npm install @theshelf/http
```

## How to use

The basic set up looks like this.

```ts
import Http, { FetchDriver } from '@theshelf/http';

const driver = new FetchDriver();
const http = new Http(driver);

// Perform operations with the http instance
```

Optionally, pass a logger from `@theshelf/logging` as second argument. Without it, nothing is logged.

```ts
import Logger, { ConsoleDriver } from '@theshelf/logging';

const logger = new Logger(new ConsoleDriver());
const http = new Http(driver, logger);
```

## Operations

All operations take a [URL](https://developer.mozilla.org/en-US/docs/Web/API/URL) object. Strings are not accepted.

```ts
const url = new URL('https://example.com/resource');

// Perform a GET request
const response: Response = await http.get(url);

// Perform a GET request with options
const response: Response = await http.get(url, { headers, timeout });

// Perform a POST request with options
const response: Response = await http.post(url, body, { headers, timeout });

// Perform a PUT request with options
const response: Response = await http.put(url, body, { headers, timeout });

// Perform a PATCH request with options
const response: Response = await http.patch(url, body, { headers, timeout });

// Perform a DELETE request with options
const response: Response = await http.delete(url, { headers, timeout });

// Perform a HEAD request with options
const response: Response = await http.head(url, { headers, timeout });
```

## Request options

All options are optional.

| Option | Type | Description |
| --- | --- | --- |
| `headers` | `Record<string, string>` | The headers of the request |
| `timeout` | `number` | The time limit in milliseconds, a whole number up to 2147483647 |
| `redirect` | `'follow'` or `'manual'` | Whether redirects are followed, `'follow'` by default |

The type is exported as `RequestOptions`.

```ts
import type { RequestOptions } from '@theshelf/http';

const options: RequestOptions = {
    headers: { 'Accept': 'application/json' },
    timeout: 5000
};

const response: Response = await http.get(url, options);
```

### Timeout

A request that takes longer than its `timeout` fails with a `RequestFailed` error with the code `TIMEOUT`.

There is no default timeout. A request without one can wait forever when the other side does not answer.

With the Fetch driver, the timeout also covers reading the response body. When the time runs out after the response is returned, reading the body (for example with `response.json()`) rejects with the original `TimeoutError` instead of a `RequestFailed`.

### Redirects

Redirects are followed by default. With `redirect: 'manual'`, the redirect itself is returned as a normal response, with its 3xx status and `Location` header.

```ts
const response: Response = await http.get(url, { headers: { 'X-API-Key': key }, redirect: 'manual' });
const location: string | null = response.headers.get('Location');
```

Following a redirect can send sensitive data to another host. With the Fetch driver, the `Authorization` and `Cookie` headers are dropped when a redirect goes to another origin, but other headers, such as `X-API-Key`, are sent along. The body is usually sent too. Use `'manual'` for requests with such a header or with sensitive data, and check the location before requesting it.

The values are also available as the `RedirectModes` constant. Other values, including the `'error'` of `fetch`, are refused with a `RequestFailed` error.

## URL restrictions

Only `http` and `https` URLs are accepted, without a username or password. Other URLs are refused with a `RequestFailed` error. Pass credentials in a header instead.

## Request body

The `post`, `put` and `patch` operations take the body as second argument, before the options. Any value is accepted. The following types are sent unchanged:

* `string`, including strings that already contain JSON
* `FormData`
* `URLSearchParams`
* `Blob`
* `ArrayBuffer`
* Typed arrays, including `Buffer`
* `ReadableStream`

All other values, like plain objects and arrays, are sent as JSON. No body is sent when the value is `undefined`.

For values sent as JSON, the `Content-Type` header is `application/json` by default. To use a different JSON type, pass your own header. It must be `application/json`, `text/json` or a type that ends with `+json`. Other types, such as `application/xml`, are refused with a `RequestFailed` error.

```ts
const headers: Record<string, string> = { 'Content-Type': 'application/merge-patch+json' };
const response: Response = await http.patch(url, body, { headers });
```

To send another format, such as XML, pass the body as a string with its own `Content-Type`. Strings are sent as `text/plain` when you pass none.

Do not pass a `Content-Type` header with `FormData`. It is set automatically, because it must contain the generated boundary.

## Response model

The result of every request is a standard Fetch API [Response](https://developer.mozilla.org/en-US/docs/Web/API/Response) object.

## Errors

A response with a 4xx or 5xx status is not an error, and is returned like any other response. The errors of this package extend `HttpError`. There is one:

* `RequestFailed` - the request could not be sent or got no response, for example because of a refused connection, an unknown host, an invalid header value, an invalid or expired timeout, an unknown redirect mode, a URL that is not accepted, or a content type that does not match a JSON body.

`RequestFailed` has a `code` with the reason of the failure, such as `ECONNREFUSED`, or `undefined` when there is none. The code is also in the message. Codes are specific to the driver, so another driver can use other codes for the same failure. The exception is `TIMEOUT`, which is the same for every driver. The underlying error is available as `cause`. It can contain header values, so be careful with logging it.

```ts
import { RequestFailed } from '@theshelf/http';

try
{
    const response: Response = await http.get(url);
}
catch (error)
{
    if (error instanceof RequestFailed && error.code === 'ENOTFOUND')
    {
        // Handle the unknown host
    }
}
```

A body that cannot be converted to JSON, like an object with a circular reference, gives the original `TypeError`.

## Drivers

There are two drivers available.

### Fetch

This driver implements the [Node.js fetch](https://nodejs.org/api/globals.html#fetch) API.

### Memory

In-memory http client (suited for testing). It doesn't have any configuration options, but has additional operations. It only returns the responses that are mapped. A mapping matches on the method and the `URL`, including the query string and the fragment. A request without a mapping gives a `404` response with the body `Not mapped`, or without a body for `head`.

```ts
import Http, { HttpMethods, MemoryDriver } from '@theshelf/http';

const driver = new MemoryDriver();
const http = new Http(driver);

const url = new URL('https://example.com/resource');

// Add a mapping, or replace the one with the same method and URL
driver.addMapping(HttpMethods.GET, url, new Response('Hello'));

// Perform a request that returns the mapped response
const response: Response = await http.get(url);

// Get all mappings
const mappings: Map<string, Response> = driver.mappings;

// Remove all mappings
driver.clear();
```

It behaves like the Fetch driver, except that it:

* never fails a request;
* ignores the headers, body and timeout of a request, although invalid URLs, headers, content types, redirect modes and timeouts are still refused;
* treats URLs with a different fragment as different requests;
* never follows redirects, whatever the `redirect` option is, so map the final response when the request follows them;
* leaves `response.url` empty and `response.redirected` `false`;
* allows changing the headers of a response.
