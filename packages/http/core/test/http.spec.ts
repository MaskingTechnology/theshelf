
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FACTORIES, http, restoreFetch, stubFetch, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    stubFetch();
});

afterEach(() =>
{
    restoreFetch();
});

describe('Http', () =>
{
    describe.each(['post', 'put', 'patch'] as const)('.%s(url, body)', (operation) =>
    {
        it('should use the matching HTTP method', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.TEXT);

            expect(response.headers.get('X-Method')).toBe(operation.toUpperCase());
        });

        it('should send plain objects as JSON', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.OBJECT);

            await expect(response.text()).resolves.toBe(VALUES.OBJECT_JSON);
        });

        it('should send strings unchanged', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.TEXT);

            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should send JSON strings unchanged', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.JSON);

            await expect(response.text()).resolves.toBe(VALUES.JSON);
        });

        it('should send form data', async () =>
        {
            const response = await http[operation](VALUES.URL, FACTORIES.createFormData());

            const formData = await response.formData();
            const file = formData.get('file') as File;

            expect(formData.get('name')).toBe('John Doe');
            expect(file.name).toBe('hello.txt');
            await expect(file.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should send URL search parameters', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.SEARCH_PARAMS);

            await expect(response.text()).resolves.toBe(VALUES.SEARCH_PARAMS_TEXT);
        });

        it('should send blobs', async () =>
        {
            const response = await http[operation](VALUES.URL, VALUES.BLOB);

            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it.each([
            ['array buffers', VALUES.ARRAY_BUFFER],
            ['typed arrays', VALUES.TYPED_ARRAY],
            ['buffers', VALUES.BUFFER]
        ])('should send the bytes of %s', async (_, body) =>
        {
            const response = await http[operation](VALUES.URL, body);

            const received = new Uint8Array(await response.arrayBuffer());

            expect(Array.from(received)).toEqual(VALUES.BYTES);
        });

        it('should send readable streams', async () =>
        {
            const response = await http[operation](VALUES.URL, FACTORIES.createStream());

            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should set the duplex option for readable streams', async () =>
        {
            await http[operation](VALUES.URL, FACTORIES.createStream());

            expect(fetch).toHaveBeenCalledExactlyOnceWith(VALUES.URL, expect.objectContaining({ duplex: 'half' }));
        });

        it('should not set the duplex option for other bodies', async () =>
        {
            await http[operation](VALUES.URL, VALUES.TEXT);

            expect(fetch).toHaveBeenCalledExactlyOnceWith(VALUES.URL, expect.not.objectContaining({ duplex: 'half' }));
        });

        it('should send no body when it is undefined', async () =>
        {
            const response = await http[operation](VALUES.URL, undefined);

            await expect(response.text()).resolves.toBe('');
        });
    });
});
