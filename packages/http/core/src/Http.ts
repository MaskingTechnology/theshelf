
import type Logger from '@theshelf/logging';

import type { Driver } from './definitions/interfaces.js';
import type { PreparedRequest, RequestOptions } from './definitions/types.js';
import RequestFailed from './errors/RequestFailed.js';
import createRequest from './utils/createRequest.js';

const TIMEOUT_CODE = 'TIMEOUT';

export default class Http
{
    readonly #driver: Driver;
    
    readonly #logger?: Logger;

    constructor(driver: Driver, logger?: Logger)
    {
        this.#driver = driver;
        
        this.#logger = logger?.for(Http.name)
                              .for(this.#driver.name);
    }

    async get(url: URL, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Getting', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options);

            return await this.#receiveResponse(this.#driver.get(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Get', url, 'failed with error', error);

            throw error;
        }
    }

    async post(url: URL, body: unknown, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Posting', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options, body);

            return await this.#receiveResponse(this.#driver.post(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Post', url, 'failed with error', error);

            throw error;
        }
    }

    async put(url: URL, body: unknown, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Putting', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options, body);

            return await this.#receiveResponse(this.#driver.put(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Put', url, 'failed with error', error);

            throw error;
        }
    }

    async patch(url: URL, body: unknown, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Patching', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options, body);

            return await this.#receiveResponse(this.#driver.patch(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Patch', url, 'failed with error', error);

            throw error;
        }
    }

    async delete(url: URL, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Deleting', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options);

            return await this.#receiveResponse(this.#driver.delete(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Delete', url, 'failed with error', error);

            throw error;
        }
    }

    async head(url: URL, options?: RequestOptions): Promise<Response>
    {
        this.#logger?.debug('Heading', url);

        try
        {
            this.#validateUrl(url);

            const request = this.#prepareRequest(options);

            return await this.#receiveResponse(this.#driver.head(url, request), request);
        }
        catch (error)
        {
            this.#logger?.error('Head', url, 'failed with error', error);

            throw error;
        }
    }

    #prepareRequest(options?: RequestOptions, body?: unknown): PreparedRequest
    {
        this.#validateHeaders(options?.headers);

        const request = createRequest(body, options?.headers);
        const signal = this.#createSignal(options?.timeout);

        return { ...request, signal, redirect: options?.redirect };
    }

    #createSignal(timeout?: number): AbortSignal | undefined
    {
        if (timeout === undefined) return undefined;

        try
        {
            return AbortSignal.timeout(timeout);
        }
        catch (error)
        {
            throw new RequestFailed(undefined, { cause: error });
        }
    }

    // Drivers reject in their own way when the signal expires, so the timeout is recognized by the signal.
    async #receiveResponse(response: Promise<Response>, request: PreparedRequest): Promise<Response>
    {
        try
        {
            return await response;
        }
        catch (error)
        {
            if (request.signal?.aborted === true)
            {
                throw new RequestFailed(TIMEOUT_CODE, { cause: error });
            }

            throw error;
        }
    }

    #validateUrl(url: URL): void
    {
        if (url.username !== '' || url.password !== '')
        {
            throw new RequestFailed(undefined, { cause: new Error('Credentials not allowed in URL') });
        }
    }

    #validateHeaders(headers?: Record<string, string>): void
    {
        try
        {
            new Headers(headers);
        }
        catch (error)
        {
            throw new RequestFailed(undefined, { cause: error });
        }
    }
}
