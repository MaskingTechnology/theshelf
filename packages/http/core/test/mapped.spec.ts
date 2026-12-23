
import { beforeEach, describe, expect, it } from 'vitest';

import { HttpMethods } from '../src/index.js';

import { mappedDriver, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    mappedDriver.clear();
});

describe('Mapped', () =>
{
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
});
