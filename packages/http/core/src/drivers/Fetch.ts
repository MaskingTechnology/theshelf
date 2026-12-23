
import { HttpMethods } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { RequestBody } from '../definitions/types.js';
import RequestFailed from '../errors/RequestFailed.js';

const STREAM_OPTIONS = { duplex: 'half' };

export default class Fetch implements Driver
{
    get name(): string { return Fetch.name; }

    get(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.#execute(url, { method: HttpMethods.GET, headers });
    }

    post(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.POST,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return this.#execute(url, options);
    }

    put(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PUT,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return this.#execute(url, options);
    }

    patch(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const options = {
            method: HttpMethods.PATCH,
            headers,
            body,
            ...this.#getStreamOptions(body)
        };

        return this.#execute(url, options);
    }

    delete(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.#execute(url, { method: HttpMethods.DELETE, headers });
    }

    head(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.#execute(url, { method: HttpMethods.HEAD, headers });
    }

    async #execute(url: URL, options: RequestInit): Promise<Response>
    {
        try
        {
            return await fetch(url, options);
        }
        catch (error)
        {
            const code = this.#getErrorCode(error);

            throw new RequestFailed(code, { cause: error });
        }
    }

    // The error of fetch itself has no code. The underlying failure is in its cause.
    #getErrorCode(error: unknown): string | undefined
    {
        const cause = error instanceof Error ? error.cause : undefined;

        if (cause instanceof Error === false || 'code' in cause === false) return undefined;

        return typeof cause.code === 'string' ? cause.code : undefined;
    }

    #getStreamOptions(body: RequestBody | undefined): typeof STREAM_OPTIONS | undefined
    {
        return body instanceof ReadableStream ? STREAM_OPTIONS : undefined;
    }
}
