
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LogLevels } from '@theshelf/logging';

import type { default as Http, RequestOptions } from '../src/index.js';
import { HttpMethods, RedirectModes, RequestFailed } from '../src/index.js';

import { fetchHttp, http, logDriver, memoryDriver, restoreFetch, stubFailingFetch, stubRedirectingFetch, stubUnansweredFetch, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    memoryDriver.clear();
    logDriver.clear();
});

afterEach(() =>
{
    vi.restoreAllMocks();
    restoreFetch();
});

describe('Http', () =>
{
    describe.each([
        ['get', HttpMethods.GET, (client: Http, url: URL, options: RequestOptions) => client.get(url, options), { headers: VALUES.HEADERS }],
        ['post', HttpMethods.POST, (client: Http, url: URL, options: RequestOptions) => client.post(url, VALUES.OBJECT, options), { body: VALUES.OBJECT_JSON, headers: VALUES.PREPARED_HEADERS }],
        ['put', HttpMethods.PUT, (client: Http, url: URL, options: RequestOptions) => client.put(url, VALUES.OBJECT, options), { body: VALUES.OBJECT_JSON, headers: VALUES.PREPARED_HEADERS }],
        ['patch', HttpMethods.PATCH, (client: Http, url: URL, options: RequestOptions) => client.patch(url, VALUES.OBJECT, options), { body: VALUES.OBJECT_JSON, headers: VALUES.PREPARED_HEADERS }],
        ['delete', HttpMethods.DELETE, (client: Http, url: URL, options: RequestOptions) => client.delete(url, options), { headers: VALUES.HEADERS }],
        ['head', HttpMethods.HEAD, (client: Http, url: URL, options: RequestOptions) => client.head(url, options), { headers: VALUES.HEADERS }]
    ] as const)('.%s()', (operation, method, execute, preparedRequest) =>
    {
        const options = { headers: VALUES.HEADERS };

        it('should return the response of the driver', async () =>
        {
            memoryDriver.addMapping(method, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

            const response = await execute(http, VALUES.URL, options);

            expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        });

        // The memory driver ignores the headers and body, so the response does not show them.
        it('should pass the headers and any prepared body to the driver, without a signal', async () =>
        {
            const driverSpy = vi.spyOn(memoryDriver, operation);

            await execute(http, VALUES.URL, options);

            expect(driverSpy).toHaveBeenCalledWith(VALUES.URL, preparedRequest);
        });

        it('should log the operation with the URL', async () =>
        {
            await execute(http, VALUES.URL, options);

            const [log] = logDriver.logs;

            expect(log.level).toBe(LogLevels.DEBUG);
            expect(log.message).toContain(VALUES.LOG_MESSAGES[operation].DEBUG);
            expect(log.message).toContain(VALUES.URL.href);
        });

        it('should log and rethrow an error of the driver unchanged', async () =>
        {
            vi.spyOn(memoryDriver, operation).mockRejectedValueOnce(VALUES.DRIVER_ERROR);

            const promise = execute(http, VALUES.URL, options);

            await expect(promise).rejects.toBe(VALUES.DRIVER_ERROR);

            const [, log] = logDriver.logs;

            expect(log.level).toBe(LogLevels.ERROR);
            expect(log.message).toContain(VALUES.LOG_MESSAGES[operation].ERROR);
            expect(log.message).toContain(VALUES.URL.href);
            expect(log.message).toContain('failed with error');
            expect(log.message).toContain(VALUES.DRIVER_ERROR.message);
        });

        it.each([
            ['username', VALUES.URL_WITH_USERNAME],
            ['password', VALUES.URL_WITH_PASSWORD]
        ])('should refuse a URL with a %s', async (_, url) =>
        {
            const promise = execute(http, url, options);

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: VALUES.CREDENTIALS_ERROR });
        });

        it('should refuse an invalid header without repeating its value', async () =>
        {
            const promise = execute(http, VALUES.URL, { headers: VALUES.INVALID_HEADERS });

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: expect.any(TypeError) });
        });

        it('should fail with a timeout when the request is not answered in time', async () =>
        {
            stubUnansweredFetch();

            const promise = execute(fetchHttp, VALUES.URL, { timeout: VALUES.TIMEOUT });

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({
                code: 'TIMEOUT',
                message: 'Request failed: TIMEOUT',
                cause: { name: 'RequestFailed', cause: { name: 'TimeoutError' } }
            });

            const [, log] = logDriver.logs;

            expect(log.message).toContain('Request failed: TIMEOUT');
        });

        it('should keep the error of a request that fails within its timeout', async () =>
        {
            stubFailingFetch(VALUES.FETCH_ERRORS.WITH_CODE);

            const promise = execute(fetchHttp, VALUES.URL, { timeout: VALUES.LONG_TIMEOUT });

            await expect(promise).rejects.toMatchObject({ code: 'ECONNREFUSED', cause: VALUES.FETCH_ERRORS.WITH_CODE });
        });

        it('should return the redirect itself when following is turned off', async () =>
        {
            stubRedirectingFetch();

            const response = await execute(fetchHttp, VALUES.URL, { redirect: 'manual' });

            expect(response.status).toBe(VALUES.REDIRECT_OPTIONS.status);
            expect(response.headers.get('Location')).toBe(VALUES.REDIRECT_OPTIONS.headers.Location);
        });

        it.each([
            ['by default', {}],
            ['when asked to', { redirect: RedirectModes.FOLLOW }]
        ])('should follow a redirect %s', async (_, redirectOptions) =>
        {
            stubRedirectingFetch();

            const response = await execute(fetchHttp, VALUES.URL, redirectOptions);

            expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        });

        it('should refuse an invalid timeout', async () =>
        {
            const promise = execute(http, VALUES.URL, { timeout: VALUES.INVALID_TIMEOUT });

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: expect.any(RangeError) });
        });
    });
});
