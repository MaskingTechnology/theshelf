
import type Logger from '@theshelf/logging';

import type { Driver } from './definitions/interfaces.js';
import RequestFailed from './errors/RequestFailed.js';
import createRequest from './utils/createRequest.js';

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

    async get(url: URL, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Getting', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            return await this.#driver.get(url, headers);
        }
        catch (error)
        {
            this.#logger?.error('Get', url, 'failed with error', error);

            throw error;
        }
    }

    async post(url: URL, body: unknown, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Posting', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            const request = createRequest(body, headers);

            return await this.#driver.post(url, request.body, request.headers);
        }
        catch (error)
        {
            this.#logger?.error('Post', url, 'failed with error', error);

            throw error;
        }
    }

    async put(url: URL, body: unknown, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Putting', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            const request = createRequest(body, headers);

            return await this.#driver.put(url, request.body, request.headers);
        }
        catch (error)
        {
            this.#logger?.error('Put', url, 'failed with error', error);

            throw error;
        }
    }

    async patch(url: URL, body: unknown, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Patching', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            const request = createRequest(body, headers);

            return await this.#driver.patch(url, request.body, request.headers);
        }
        catch (error)
        {
            this.#logger?.error('Patch', url, 'failed with error', error);

            throw error;
        }
    }

    async delete(url: URL, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Deleting', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            return await this.#driver.delete(url, headers);
        }
        catch (error)
        {
            this.#logger?.error('Delete', url, 'failed with error', error);

            throw error;
        }
    }

    async head(url: URL, headers?: Record<string, string>): Promise<Response>
    {
        this.#logger?.debug('Heading', url);

        try
        {
            this.#validateUrl(url);
            this.#validateHeaders(headers);

            return await this.#driver.head(url, headers);
        }
        catch (error)
        {
            this.#logger?.error('Head', url, 'failed with error', error);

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
