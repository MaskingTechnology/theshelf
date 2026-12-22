
import { HttpMethods } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { RequestBody } from '../definitions/types.js';

const STREAM_OPTIONS = { duplex: 'half' };

export default class Fetch implements Driver
{
    get name(): string { return Fetch.name; }

    get(url: string, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.GET, headers });
    }

    post(url: string, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.POST,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    put(url: string, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PUT,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    patch(url: string, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PATCH,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return fetch(url, options);
    }

    delete(url: string, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.DELETE, headers });
    }

    head(url: string, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return fetch(url, { method: HttpMethods.HEAD, headers });
    }

    #getStreamOptions(body: RequestBody | undefined): typeof STREAM_OPTIONS | undefined
    {
        return body instanceof ReadableStream ? STREAM_OPTIONS : undefined;
    }
}
