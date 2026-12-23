
import type Logger from '@theshelf/logging';

import type { Driver } from './definitions/interfaces.js';
import type { PreparedRequest, RequestOptions } from './definitions/types.js';
import RequestFailed from './errors/RequestFailed.js';

import createRequest from './utils/createRequest.js';
import validateHeaders from './utils/validateHeaders.js';
import validateRedirect from './utils/validateRedirect.js';
import validateUrl from './utils/validateUrl.js';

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
            validateUrl(url);

            const request = this.#prepareRequest(options);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.get(url, request), signal);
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
            validateUrl(url);

            const request = this.#prepareRequest(options, body);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.post(url, request), signal);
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
            validateUrl(url);

            const request = this.#prepareRequest(options, body);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.put(url, request), signal);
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
            validateUrl(url);

            const request = this.#prepareRequest(options, body);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.patch(url, request), signal);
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
            validateUrl(url);

            const request = this.#prepareRequest(options);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.delete(url, request), signal);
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
            validateUrl(url);

            const request = this.#prepareRequest(options);
            const signal = request.signal;

            return await this.#receiveResponse(this.#driver.head(url, request), signal);
        }
        catch (error)
        {
            this.#logger?.error('Head', url, 'failed with error', error);

            throw error;
        }
    }

    #prepareRequest(options?: RequestOptions, body?: unknown): PreparedRequest
    {
        validateHeaders(options?.headers);
        validateRedirect(options?.redirect);

        const signal = this.#createSignal(options?.timeout);

        return createRequest(body, options?.headers, signal, options?.redirect);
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
    async #receiveResponse(response: Promise<Response>, signal?: AbortSignal): Promise<Response>
    {
        try
        {
            return await response;
        }
        catch (error)
        {
            if (signal?.aborted === true)
            {
                throw new RequestFailed(TIMEOUT_CODE, { cause: error });
            }

            throw error;
        }
    }
}
