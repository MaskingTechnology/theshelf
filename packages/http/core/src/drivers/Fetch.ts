
import { HttpMethods } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { RequestBody } from '../definitions/types.js';

const STREAM_OPTIONS = { duplex: 'half' };

export default class Fetch implements Driver
{
    get name(): string { return Fetch.name; }

    get(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.GET, headers });
    }

    post(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.POST,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    put(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PUT,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    patch(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PATCH,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    delete(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.DELETE, headers });
    }

    head(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.HEAD, headers });
    }

    #getStreamOptions(body: RequestBody | undefined): typeof STREAM_OPTIONS | undefined
    {
        return body instanceof ReadableStream ? STREAM_OPTIONS : undefined;
    }
}
