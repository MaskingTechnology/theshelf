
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

URLs with a username or password are refused with a `RequestFailed` error. Pass credentials in a header instead.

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

A response with a 4xx or 5xx status is not an error, and is returned like any other response. The errors of this package extend `HttpError`. There is one:

* `RequestFailed` - the request could not be sent or got no response, for example because of a refused connection, an unknown host, an invalid header value or a URL with a username or password.

`RequestFailed` has a `code` with the reason of the failure, such as `ECONNREFUSED`, or `undefined` when there is none. The code is also in the message. Codes are specific to the driver, so another driver can use other codes for the same failure. The underlying error is available as `cause`. It can contain header values, so be careful with logging it.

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

In-memory http client (suited for testing). It doesn't have any configuration options, but has additional operations. It only returns the responses that are mapped. A mapping matches on the method and the `URL`, including the query string and the fragment. A request without a mapping gives a `404` response.

```ts
// Add a mapping, or replace the one with the same method and URL
driver.addMapping(method, url, response);

// Get all mappings
const mappings: Map<string, Response> = driver.mappings;

// Remove all mappings
driver.clear();
```

It behaves like the Fetch driver, except that it:

* never fails a request;
* ignores the headers and body of a request;
* treats URLs with a different fragment as different requests;
* does not follow redirects, so map the final response;
* leaves `response.url` empty and `response.redirected` `false`;
* allows changing the headers of a response;
* accepts every URL scheme.
