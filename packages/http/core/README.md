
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

## Operations

All operations take a [URL](https://developer.mozilla.org/en-US/docs/Web/API/URL) object. Strings are not accepted.

```ts
const url = new URL('https://example.com/resource');

// Perform a GET request
const response: Response = await http.get(url);

// Perform a GET request with optional headers
const headers: Record<string, string> = { 'Accept': 'application/json' };
const response: Response = await http.get(url, headers);

// Perform a POST request with optional headers
const headers: Record<string, string> = { 'Accept': 'application/json' };
const response: Response = await http.post(url, data, headers);

// Perform a PUT request with optional headers
const headers: Record<string, string> = { 'Accept': 'application/json' };
const response: Response = await http.put(url, data, headers);

// Perform a PATCH request with optional headers
const headers: Record<string, string> = { 'Accept': 'application/json' };
const response: Response = await http.patch(url, data, headers);

// Perform a DELETE request with optional headers
const headers: Record<string, string> = { };
const response: Response = await http.delete(url, headers);

// Perform a HEAD request with optional headers
const headers: Record<string, string> = { };
const response: Response = await http.head(url, headers);
```

## Credentials in URLs

URLs with a username or password are refused with a `CredentialsNotAllowed` error, which extends `HttpError`. Pass credentials in a header instead.

## Request body

The `post`, `put` and `patch` operations accept any value as body. The following types are sent unchanged:

* `string`, including strings that already contain JSON
* `FormData`
* `URLSearchParams`
* `Blob`
* `ArrayBuffer`
* Typed arrays, including `Buffer`
* `ReadableStream`

All other values, like plain objects and arrays, are sent as JSON. No body is sent when the value is `undefined`.

For values sent as JSON, the `Content-Type` header is `application/json` by default. To use a different JSON type, pass your own header:

```ts
const headers: Record<string, string> = { 'Content-Type': 'application/merge-patch+json' };
const response: Response = await http.patch(url, data, headers);
```

Strings are sent as `text/plain` when you pass no `Content-Type`.

Do not pass a `Content-Type` header with `FormData`. It is set automatically, because it must contain the generated boundary.

## Response model

The result of every request is a standard [ECMAScript Response](https://developer.mozilla.org/en-US/docs/Web/API/Response) object.

## Errors

A response with a 4xx or 5xx status is not an error, and is returned like any other response. The errors of this package extend `HttpError`:

* `CredentialsNotAllowed` - the URL contains a username or password.
* `RequestFailed` - the request could not be sent or got no response, for example because of a refused connection, an unknown host or an invalid header value.

`RequestFailed` has a `code` with the reason of the failure, such as `ECONNREFUSED`, or `undefined` when there is none. The code is also in the message. Codes are specific to the driver, so another driver can use other codes for the same failure. The original error is available as `cause`. It can contain header values, so be careful with logging it.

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

### Mapped

In-memory http client (suited for testing). It doesn't have any configuration options, but has additional operations. A mapping matches on the method and the complete `URL`, including the query string and fragment.

```ts
// Add a mapping
driver.setMapping(method, url, response);

// Get a mapping 
const response: Response | undefined = driver.getMapping(method, url);

// Remove a mapping
driver.removeMapping(method, url);

// Remove all mappings
driver.clear();
```
