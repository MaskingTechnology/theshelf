
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LogLevels } from '@theshelf/logging';

import { HttpMethods, RequestFailed } from '../src/index.js';

import { http, logDriver, memoryDriver, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    memoryDriver.clear();
    logDriver.clear();
});

afterEach(() =>
{
    vi.restoreAllMocks();
});

describe('Http', () =>
{
    describe.each([
        ['get', HttpMethods.GET, [VALUES.HEADERS], [VALUES.HEADERS]],
        ['post', HttpMethods.POST, [VALUES.OBJECT, VALUES.HEADERS], [VALUES.OBJECT_JSON, VALUES.PREPARED_HEADERS]],
        ['put', HttpMethods.PUT, [VALUES.OBJECT, VALUES.HEADERS], [VALUES.OBJECT_JSON, VALUES.PREPARED_HEADERS]],
        ['patch', HttpMethods.PATCH, [VALUES.OBJECT, VALUES.HEADERS], [VALUES.OBJECT_JSON, VALUES.PREPARED_HEADERS]],
        ['delete', HttpMethods.DELETE, [VALUES.HEADERS], [VALUES.HEADERS]],
        ['head', HttpMethods.HEAD, [VALUES.HEADERS], [VALUES.HEADERS]]
    ] as const)('.%s()', (operation, method, args, driverArgs) =>
    {
        const execute = http[operation].bind(http) as (url: URL, ...args: readonly unknown[]) => Promise<Response>;

        it('should return the response of the driver', async () =>
        {
            memoryDriver.addMapping(method, VALUES.URL, new Response(VALUES.TEXT, VALUES.RESPONSE_OPTIONS));

            const response = await execute(VALUES.URL, ...args);

            expect(response.status).toBe(VALUES.RESPONSE_OPTIONS.status);
        });

        // The memory driver ignores the headers and body, so the response does not show them.
        it('should pass the headers and any prepared body to the driver', async () =>
        {
            const driverSpy = vi.spyOn(memoryDriver, operation);

            await execute(VALUES.URL, ...args);

            expect(driverSpy).toHaveBeenCalledWith(VALUES.URL, ...driverArgs);
        });

        it('should log the operation with the URL', async () =>
        {
            await execute(VALUES.URL, ...args);

            const [log] = logDriver.logs;

            expect(log.level).toBe(LogLevels.DEBUG);
            expect(log.message).toContain(VALUES.LOG_MESSAGES[operation].DEBUG);
            expect(log.message).toContain(VALUES.URL.href);
        });

        it('should log and rethrow an error of the driver unchanged', async () =>
        {
            vi.spyOn(memoryDriver, operation).mockRejectedValueOnce(VALUES.DRIVER_ERROR);

            const promise = execute(VALUES.URL, ...args);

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
            const promise = execute(url, ...args);

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: VALUES.CREDENTIALS_ERROR });
        });

        it('should refuse an invalid header without repeating its value', async () =>
        {
            const promise = execute(VALUES.URL, ...args.slice(0, -1), VALUES.INVALID_HEADERS);

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toMatchObject({ code: undefined, message: 'Request failed', cause: expect.any(TypeError) });
        });
    });
});
