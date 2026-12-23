
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { HttpError, RedirectModes, RequestFailed } from '../src/index.js';

import { FACTORIES, fetchDriver, restoreFetch, stubFailingFetch, stubFetch, stubRedirectingFetch, stubUnansweredFetch, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    stubFetch();
});

afterEach(() =>
{
    restoreFetch();
});

describe('Fetch', () =>
{
    it('should be named after its class', () =>
    {
        expect(fetchDriver.name).toBe('Fetch');
    });

    it.each(['get', 'delete', 'head'] as const)('should send the method, URL and headers for .%s()', async (operation) =>
    {
        const response = await fetchDriver[operation](VALUES.URL_WITH_QUERY, { headers: VALUES.HEADERS });

        expect(response.headers.get('X-Method')).toBe(operation.toUpperCase());
        expect(response.headers.get('X-URL')).toBe(VALUES.URL_WITH_QUERY.href);
        expect(response.headers.get('Accept')).toBe(VALUES.HEADERS.Accept);
        await expect(response.text()).resolves.toBe('');
    });

    describe.each(['post', 'put', 'patch'] as const)('.%s()', (operation) =>
    {
        it('should send the method, URL, headers and body', async () =>
        {
            const response = await fetchDriver[operation](VALUES.URL_WITH_QUERY, { body: VALUES.TEXT, headers: VALUES.HEADERS });

            expect(response.headers.get('X-Method')).toBe(operation.toUpperCase());
            expect(response.headers.get('X-URL')).toBe(VALUES.URL_WITH_QUERY.href);
            expect(response.headers.get('Accept')).toBe(VALUES.HEADERS.Accept);
            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should set the duplex option for readable streams', async () =>
        {
            const response = await fetchDriver[operation](VALUES.URL, { body: FACTORIES.createStream() });

            expect(fetch).toHaveBeenCalledExactlyOnceWith(VALUES.URL, expect.objectContaining({ duplex: 'half' }));
            await expect(response.text()).resolves.toBe(VALUES.TEXT);
        });

        it('should not set the duplex option for other bodies', async () =>
        {
            await fetchDriver[operation](VALUES.URL, { body: VALUES.TEXT });

            expect(fetch).toHaveBeenCalledExactlyOnceWith(VALUES.URL, expect.not.objectContaining({ duplex: 'half' }));
        });
    });

    it.each(['get', 'post', 'put', 'patch', 'delete', 'head'] as const)('should stop .%s() when the signal is aborted', async (operation) =>
    {
        stubUnansweredFetch();
        const controller = new AbortController();

        const promise = fetchDriver[operation](VALUES.URL, { signal: controller.signal });
        controller.abort(VALUES.ABORT_ERROR);

        await expect(promise).rejects.toThrow(RequestFailed);
        await expect(promise).rejects.toHaveProperty('cause', VALUES.ABORT_ERROR);
    });

    it.each(['get', 'post', 'put', 'patch', 'delete', 'head'] as const)('should not follow a redirect for .%s() when following is turned off', async (operation) =>
    {
        stubRedirectingFetch();

        const response = await fetchDriver[operation](VALUES.URL, { redirect: RedirectModes.MANUAL });

        expect(response.status).toBe(VALUES.REDIRECT_OPTIONS.status);
    });

    it('should leave the content type of form data with its boundary to fetch', async () =>
    {
        const response = await fetchDriver.post(VALUES.URL, { body: FACTORIES.createFormData() });

        const formData = await response.formData();

        expect(formData.get('name')).toBe(VALUES.TEXT);
    });

    describe('failures', () =>
    {
        it.each([
            ['with a code', VALUES.FETCH_ERRORS.WITH_CODE, 'ECONNREFUSED', 'Request failed: ECONNREFUSED'],
            ['without a code', VALUES.FETCH_ERRORS.WITHOUT_CODE, undefined, 'Request failed']
        ])('should reject with the original error as cause for a failure %s', async (_, cause, code, message) =>
        {
            stubFailingFetch(cause);

            const promise = fetchDriver.get(VALUES.URL, {});

            await expect(promise).rejects.toStrictEqual(new RequestFailed(code, { cause }));
            await expect(promise).rejects.toBeInstanceOf(HttpError);
            await expect(promise).rejects.toMatchObject({ code, message });
            await expect(promise).rejects.toHaveProperty('cause', cause);
        });

        it('should reject an invalid header without repeating its value', async () =>
        {
            const promise = fetchDriver.get(VALUES.URL, { headers: VALUES.INVALID_HEADERS });

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: expect.any(TypeError) });
        });
    });
});
