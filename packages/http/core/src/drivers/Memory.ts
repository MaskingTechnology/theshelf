
/* eslint @typescript-eslint/no-unused-vars: "off" */

import { HttpMethods } from '../definitions/constants.js';
import type { HttpMethod } from '../definitions/constants.js';
import type { Driver } from '../definitions/interfaces.js';
import type { PreparedRequest } from '../definitions/types.js';

const STATUS_NOT_FOUND = 404;
const NOT_MAPPED_TEXT = 'Not mapped';

export default class Memory implements Driver
{
    readonly #mappings = new Map<string, Response>();

    get name() { return Memory.name; }

    get mappings() { return this.#mappings; }

    addMapping(method: HttpMethod, url: URL, response: Response): void
    {
        const id = this.#createMappingId(method, url);

        this.#mappings.set(id, response.clone());
    }

    async get(url: URL, request: PreparedRequest): Promise<Response>
    {
        return this.#getResponse(HttpMethods.GET, url);
    }

    async post(url: URL, request: PreparedRequest): Promise<Response>
    {
        return this.#getResponse(HttpMethods.POST, url);
    }

    async put(url: URL, request: PreparedRequest): Promise<Response>
    {
        return this.#getResponse(HttpMethods.PUT, url);
    }

    async patch(url: URL, request: PreparedRequest): Promise<Response>
    {
        return this.#getResponse(HttpMethods.PATCH, url);
    }

    async delete(url: URL, request: PreparedRequest): Promise<Response>
    {
        return this.#getResponse(HttpMethods.DELETE, url);
    }

    async head(url: URL, request: PreparedRequest): Promise<Response>
    {
        const response = this.#getResponse(HttpMethods.HEAD, url);

        return this.#removeBody(response);
    }

    clear(): void
    {
        this.#mappings.clear();
    }

    #createMappingId(method: HttpMethod, url: URL): string
    {
        return `${method.toUpperCase()} ${url.href}`;
    }

    #getResponse(method: HttpMethod, url: URL): Response
    {
        const id = this.#createMappingId(method, url);
        const response = this.#mappings.get(id);

        return response === undefined
            ? this.#createNotMappedResponse()
            : response.clone();
    }

    #createNotMappedResponse(): Response
    {
        return new Response(NOT_MAPPED_TEXT, { status: STATUS_NOT_FOUND });
    }

    #removeBody(response: Response): Response
    {
        const { status, statusText, headers } = response;

        return new Response(null, { status, statusText, headers });
    }
}
