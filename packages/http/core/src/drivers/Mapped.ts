
/* eslint @typescript-eslint/no-unused-vars: "off" */

import { HttpMethods } from '../definitions/constants.js';
import type { HttpMethod } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { RequestBody } from '../definitions/types.js';

const STATUS_NOT_FOUND = 404;

export default class Mapped implements Driver
{
    readonly #mappings = new Map<string, Response>();

    get name(): string { return Mapped.name; }

    setMapping(method: HttpMethod, url: URL, response: Response): void
    {
        const id = this.#createCacheId(method, url);

        this.#mappings.set(id, response);
    }

    getMapping(method: HttpMethod, url: URL): Response | undefined
    {
        const id = this.#createCacheId(method, url);

        return this.#mappings.get(id)?.clone();
    }

    removeMapping(method: HttpMethod, url: URL): void
    {
        const id = this.#createCacheId(method, url);

        this.#mappings.delete(id);
    }

    async get(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.getMapping(HttpMethods.GET, url)
            ?? this.#createNotMappedResponse();
    }

    async post(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.getMapping(HttpMethods.POST, url)
            ?? this.#createNotMappedResponse();
    }

    async put(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.getMapping(HttpMethods.PUT, url)
            ?? this.#createNotMappedResponse();
    }

    async patch(url: URL, body: RequestBody | undefined, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.getMapping(HttpMethods.PATCH, url)
            ?? this.#createNotMappedResponse();
    }

    async delete(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        return this.getMapping(HttpMethods.DELETE, url)
            ?? this.#createNotMappedResponse();
    }

    async head(url: URL, headers?: Record<string, string> | undefined): Promise<Response>
    {
        const response = this.getMapping(HttpMethods.HEAD, url)
            ?? this.#createNotMappedResponse();

        return this.#removeBody(response);
    }

    clear(): void
    {
        this.#mappings.clear();
    }

    #createCacheId(method: HttpMethod, url: URL): string
    {
        return `${method.toUpperCase()} ${url.href}`;
    }

    #createNotMappedResponse(): Response
    {
        return new Response('Not mapped', { status: STATUS_NOT_FOUND });
    }

    #removeBody(response: Response): Response
    {
        const { status, statusText, headers } = response;

        return new Response(null, { status, statusText, headers });
    }
}
