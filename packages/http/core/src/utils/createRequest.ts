
import type { RedirectMode } from '../definitions/constants.js';
import type { PreparedRequest, RequestBody } from '../definitions/types.js';

import validateJsonContentType from './validateJsonContentType.js';

const CONTENT_TYPE = 'Content-Type';
const JSON_CONTENT_TYPE = 'application/json';

export default function createRequest(body: unknown, headers?: Record<string, string>, signal?: AbortSignal, redirect?: RedirectMode): PreparedRequest
{
    if (body === undefined || isRequestBody(body)) return { body, headers, signal, redirect };

    // The type of JSON.stringify leaves out that functions and symbols give undefined.
    const json = JSON.stringify(body) as string | undefined;

    if (json === undefined) return { body: undefined, headers, signal, redirect };

    return { body: json, headers: createJsonHeaders(headers), signal, redirect };
}

function createJsonHeaders(headers?: Record<string, string>): Record<string, string>
{
    const jsonHeaders = new Headers(headers);
    const contentType = jsonHeaders.get(CONTENT_TYPE) ?? JSON_CONTENT_TYPE;

    validateJsonContentType(contentType);

    jsonHeaders.set(CONTENT_TYPE, contentType);

    return Object.fromEntries(jsonHeaders);
}

function isRequestBody(body: unknown): body is RequestBody
{
    return typeof body === 'string'
        || body instanceof FormData
        || body instanceof URLSearchParams
        || body instanceof Blob
        || body instanceof ArrayBuffer
        || ArrayBuffer.isView(body)
        || body instanceof ReadableStream;
}
