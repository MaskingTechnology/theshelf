
import type { RedirectMode } from '../definitions/constants.js';
import type { PreparedRequest, RequestBody } from '../definitions/types.js';

import validateJsonContentType from './validateJsonContentType.js';

const CONTENT_TYPE = 'Content-Type';
const JSON_CONTENT_TYPE = 'application/json';

export default function createRequest(body: unknown, headers?: Record<string, string>, signal?: AbortSignal, redirect?: RedirectMode): PreparedRequest
{
    if (body === undefined || isRequestBody(body))
    {
        return { body, headers, signal, redirect };
    }

    return {
        body: JSON.stringify(body),
        headers: ensureJsonContentType(headers),
        signal,
        redirect
    };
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

function ensureJsonContentType(headers?: Record<string, string>): Record<string, string>
{
    const requestHeaders = new Headers(headers);
    const contentType = requestHeaders.get(CONTENT_TYPE) ?? JSON_CONTENT_TYPE;

    validateJsonContentType(contentType);

    requestHeaders.set(CONTENT_TYPE, contentType);

    return Object.fromEntries(requestHeaders);
}
