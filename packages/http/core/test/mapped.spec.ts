
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethods } from '../src/index.js';

import { mappedDriver, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    mappedDriver.clear();
});

describe('Mapped', () =>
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
            mappedDriver.setMapping(method, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

            const response = await mappedDriver[operation](VALUES.URL, undefined);

            expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should not match a mapping of another method', async () =>
        {
            mappedDriver.setMapping(otherMethod, VALUES.URL, new Response(VALUES.TEXT));

            const response = await mappedDriver[operation](VALUES.URL, undefined);

            expect(response.status).toBe(404);
            await expect(response.text()).resolves.toBe(VALUES.NOT_MAPPED_TEXT);
        });
    });

    it('should get a mapping', async () =>
    {
        mappedDriver.setMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

        const response = mappedDriver.getMapping(HttpMethods.GET, VALUES.URL);

        expect(response?.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        await expect(response?.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should clear all mappings', () =>
    {
        mappedDriver.setMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));
        mappedDriver.setMapping(HttpMethods.POST, VALUES.URL_WITH_QUERY, new Response(VALUES.TEXT));

        mappedDriver.clear();

        expect(mappedDriver.getMapping(HttpMethods.GET, VALUES.URL)).toBeUndefined();
        expect(mappedDriver.getMapping(HttpMethods.POST, VALUES.URL_WITH_QUERY)).toBeUndefined();
    });

    it('should match a separate instance of an equal URL', async () =>
    {
        mappedDriver.setMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const response = await mappedDriver.get(new URL(VALUES.URL));

        await expect(response.text()).resolves.toBe(VALUES.TEXT);
    });

    it('should not match a URL with a different query string', async () =>
    {
        mappedDriver.setMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        const response = await mappedDriver.get(VALUES.URL_WITH_QUERY);

        expect(response.status).toBe(404);
    });

    it('should remove a mapping', () =>
    {
        mappedDriver.setMapping(HttpMethods.GET, VALUES.URL, new Response(VALUES.TEXT));

        mappedDriver.removeMapping(HttpMethods.GET, new URL(VALUES.URL));

        expect(mappedDriver.getMapping(HttpMethods.GET, VALUES.URL)).toBeUndefined();
    });

    it('should return a mapped HEAD response without a body', async () =>
    {
        mappedDriver.setMapping(HttpMethods.HEAD, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

        const response = await mappedDriver.head(VALUES.URL);

        expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        expect(response.statusText).toBe(VALUES.RESPONSE_OPTIONS.statusText);
        expect(response.headers.get('ETag')).toBe(VALUES.RESPONSE_OPTIONS.headers.ETag);
        expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.TEXT);
        await expect(response.text()).resolves.toBe('');
    });

    it('should return an unmapped HEAD response without a body', async () =>
    {
        const response = await mappedDriver.head(VALUES.URL);

        expect(response.status).toBe(404);
        expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.TEXT);
        await expect(response.text()).resolves.toBe('');
    });
});
