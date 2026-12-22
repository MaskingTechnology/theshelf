
import type { RequestBody } from '../definitions/types.js';

type PreparedRequest = {
    readonly body: RequestBody | undefined;
    readonly headers: Record<string, string> | undefined;
};

const CONTENT_TYPE = 'Content-Type';
const JSON_CONTENT_TYPE = 'application/json';

export default function createRequest(body: unknown, headers?: Record<string, string>): PreparedRequest
{
    if (body === undefined || isRequestBody(body)) return { body, headers };

    // The type of JSON.stringify leaves out that functions and symbols give undefined.
    const json = JSON.stringify(body) as string | undefined;

    if (json === undefined) return { body: undefined, headers };

    const jsonHeaders = new Headers(headers);

    if (jsonHeaders.has(CONTENT_TYPE) === false)
    {
        jsonHeaders.set(CONTENT_TYPE, JSON_CONTENT_TYPE);
    }

    return { body: json, headers: Object.fromEntries(jsonHeaders) };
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
