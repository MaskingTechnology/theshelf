
import type { RequestBody } from '../definitions/types.js';

export default function createRequestBody(body: unknown): RequestBody | undefined
{
    if (body === undefined) return undefined;

    return isRequestBody(body) ? body : JSON.stringify(body);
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
