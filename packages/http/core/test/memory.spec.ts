
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethods } from '../src/index.js';

import { memoryDriver, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    memoryDriver.clear();
});

describe('Memory', () =>
{
    describe.each([
        ['get', HttpMethods.GET, HttpMethods.POST],
        ['post', HttpMethods.POST, HttpMethods.PUT],
        ['put', HttpMethods.PUT, HttpMethods.PATCH],
        ['patch', HttpMethods.PATCH, HttpMethods.DELETE],
        ['delete', HttpMethods.DELETE, HttpMethods.GET]
    ] as const)('.%s(url)', (operation, method, otherMethod) =>
    {
        it('should return the mapped response', async () =>
        {
            memoryDriver.addMapping(method, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

            const response = await memoryDriver[operation](VALUES.URL, {});

            expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should not match a mapping of another method', async () =>
        {
            memoryDriver.addMapping(otherMethod, VALUES.URL, new Response(VALUES.TEXT));

            const response = await memoryDriver[operation](VALUES.URL, {});

            expect(response.status).toBe(404);
            await expect(response.text()).resolves.toBe(VALUES.NOT_MAPPED_TEXT);
        });
    });

    it('should expose the mappings', async () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

        const [response] = memoryDriver.mappings.values();

        expect(memoryDriver.mappings.size).toBe(1);
        expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        await expect(response.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should replace the mapping of the same method and URL', async () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response());
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const response = await memoryDriver.get(VALUES.URL, {});

        expect(memoryDriver.mappings.size).toBe(1);
        await expect(response.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should return a readable response for every request', async () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const first = await memoryDriver.get(VALUES.URL, {});
        await first.text();
        const second = await memoryDriver.get(VALUES.URL, {});

        await expect(second.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should keep the mapping when the original response is read', async () =>
    {
        const original = new Response(VALUES.TEXT);
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, original);

        await original.text();
        const response = await memoryDriver.get(VALUES.URL, {});

        await expect(response.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should refuse a response that is already read', async () =>
    {
        const original = new Response(VALUES.TEXT);
        await original.text();

        const execute = () => memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, original);

        expect(execute).toThrow(TypeError);
    });

    it('should clear all mappings', () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));
        memoryDriver.addMapping(HttpMethods.POST, VALUES.URL_WITH_QUERY, new Response(VALUES.TEXT));

        memoryDriver.clear();

        expect(memoryDriver.mappings.size).toBe(0);
    });

    it('should match a separate instance of an equal URL', async () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const response = await memoryDriver.get(new URL(VALUES.URL), {});

        await expect(response.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should not match a URL with a different query string', async () =>
    {
        memoryDriver.addMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const response = await memoryDriver.get(VALUES.URL_WITH_QUERY, {});

        expect(response.status).toBe(404);
    });

    it('should return a mapped HEAD response without a body', async () =>
    {
        memoryDriver.addMapping(HttpMethods.HEAD, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

        const response = await memoryDriver.head(VALUES.URL, {});

        expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        expect(response.statusText).toBe(VALUES.RESPONSE_OPTIONS.statusText);
        expect(response.headers.get('ETag')).toBe(VALUES.RESPONSE_OPTIONS.headers.ETag);
        expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.TEXT);
        await expect(response.text()).resolves.toBe('');
    });

    it('should return an unmapped HEAD response without a body', async () =>
    {
        const response = await memoryDriver.head(VALUES.URL, {});

        expect(response.status).toBe(404);
        expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.TEXT);
        await expect(response.text()).resolves.toBe('');
    });
});
