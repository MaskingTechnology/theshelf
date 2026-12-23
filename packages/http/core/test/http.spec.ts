
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CredentialsNotAllowed, HttpError, RequestFailed } from '../src/index.js';

import { debugSpy, errorSpy, FACTORIES, http, restoreFetch, stubFailingFetch, stubFetch, VALUES } from './fixtures/index.js';

beforeEach(() =>
{
    stubFetch();
    debugSpy.mockClear();
    errorSpy.mockClear();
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

        it.each([
            ['objects', VALUES.OBJECT],
            ['arrays', VALUES.BYTES],
            ['numbers', 1],
            ['booleans', false],
            ['null', null]
        ])('should set the JSON content type for %s', async (_, body) =>
        {
            const response = await http[operation](VALUES.URL, body);

            expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.JSON);
        });

        it.each(VALUES.CONTENT_TYPE_NAMES)('should keep only the content type of the caller given as %s for JSON', async (name) =>
        {
            const response = await http[operation](VALUES.URL, VALUES.OBJECT, { [name]: VALUES.CONTENT_TYPES.MERGE_PATCH });

            expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.MERGE_PATCH);
        });

        it.each(VALUES.CONTENT_TYPE_NAMES)('should keep the content type of the caller given as %s for strings', async (name) =>
        {
            const response = await http[operation](VALUES.URL, VALUES.JSON, { [name]: VALUES.CONTENT_TYPES.MERGE_PATCH });

            expect(response.headers.get('Content-Type')).toBe(VALUES.CONTENT_TYPES.MERGE_PATCH);
        });

        it('should keep the other headers of the caller for JSON', async () =>
        {
            await http[operation](VALUES.URL, VALUES.OBJECT, VALUES.HEADERS);

            const options = vi.mocked(fetch).mock.calls[0][1];
            const headers = new Headers(options?.headers);

            expect(headers.get('Accept')).toBe(VALUES.HEADERS.Accept);
        });

        it('should not change the headers object of the caller', async () =>
        {
            const headers = { ...VALUES.HEADERS };

            await http[operation](VALUES.URL, VALUES.OBJECT, headers);

            expect(headers).toEqual(VALUES.HEADERS);
        });

        it.each([
            ['strings', VALUES.JSON, VALUES.CONTENT_TYPES.TEXT],
            ['form data', FACTORIES.createFormData(), VALUES.CONTENT_TYPES.FORM_DATA],
            ['URL search parameters', VALUES.SEARCH_PARAMS, VALUES.CONTENT_TYPES.SEARCH_PARAMS]
        ])('should leave the content type of %s to fetch', async (_, body, contentType) =>
        {
            const response = await http[operation](VALUES.URL, body);

            expect(response.headers.get('Content-Type')).toContain(contentType);
        });

        it.each([
            ['blobs', VALUES.BLOB],
            ['buffers', VALUES.BUFFER],
            ['undefined', undefined],
            ['functions', () => VALUES.TEXT],
            ['symbols', Symbol(VALUES.TEXT)]
        ])('should not set a content type for %s', async (_, body) =>
        {
            const response = await http[operation](VALUES.URL, body);

            expect(response.headers.get('Content-Type')).toBe('');
        });
    });

    describe.each(['get', 'post', 'put', 'patch', 'delete', 'head'] as const)('.%s(url) URL handling', (operation) =>
    {
        it('should pass the complete URL to fetch', async () =>
        {
            await http[operation](VALUES.URL_WITH_QUERY, undefined);

            expect(vi.mocked(fetch).mock.calls[0][0]).toBe(VALUES.URL_WITH_QUERY);
        });

        it('should pass the URL object to the logger', async () =>
        {
            await http[operation](VALUES.URL_WITH_QUERY, undefined);

            expect(debugSpy).toHaveBeenCalledExactlyOnceWith(VALUES.LOG_MESSAGES[operation].DEBUG, VALUES.URL_WITH_QUERY);
            expect(debugSpy.mock.calls[0][1]).toBe(VALUES.URL_WITH_QUERY);
            expect(errorSpy).not.toHaveBeenCalled();
        });

        it('should pass the URL object to the logger when the request fails', async () =>
        {
            stubFailingFetch(VALUES.FETCH_ERRORS.REFUSED);

            const promise = http[operation](VALUES.URL_WITH_QUERY, undefined);

            await expect(promise).rejects.toThrow(RequestFailed);
            expect(errorSpy).toHaveBeenCalledExactlyOnceWith(VALUES.LOG_MESSAGES[operation].ERROR, VALUES.URL_WITH_QUERY, 'failed with error', new RequestFailed('ECONNREFUSED', { cause: VALUES.FETCH_ERRORS.REFUSED }));
            expect(errorSpy.mock.calls[0][1]).toBe(VALUES.URL_WITH_QUERY);
        });

        it.each([
            ['username', VALUES.URL_WITH_USERNAME],
            ['password', VALUES.URL_WITH_PASSWORD]
        ])('should refuse a URL with a %s', async (_, url) =>
        {
            const promise = http[operation](url, undefined);

            await expect(promise).rejects.toStrictEqual(new CredentialsNotAllowed());
            await expect(promise).rejects.toHaveProperty('message', expect.not.stringContaining(url.host));
            expect(fetch).not.toHaveBeenCalled();
        });
    });

    describe.each(['get', 'post', 'put', 'patch', 'delete', 'head'] as const)('.%s(url) failures', (operation) =>
    {
        it.each([
            ['refused connection', VALUES.FETCH_ERRORS.REFUSED, 'ECONNREFUSED', 'Request failed: ECONNREFUSED'],
            ['missing host', VALUES.FETCH_ERRORS.NOT_FOUND, 'ENOTFOUND', 'Request failed: ENOTFOUND'],
            ['closed socket', VALUES.FETCH_ERRORS.SOCKET, 'UND_ERR_SOCKET', 'Request failed: UND_ERR_SOCKET'],
            ['failure without a code', VALUES.FETCH_ERRORS.WITHOUT_CODE, undefined, 'Request failed']
        ])('should reject with the code and the original error as cause for a %s', async (_, cause, code, message) =>
        {
            stubFailingFetch(cause);

            const promise = http[operation](VALUES.URL, undefined);

            await expect(promise).rejects.toStrictEqual(new RequestFailed(code, { cause }));
            await expect(promise).rejects.toBeInstanceOf(HttpError);
            await expect(promise).rejects.toHaveProperty('code', code);
            await expect(promise).rejects.toHaveProperty('message', message);
            await expect(promise).rejects.toHaveProperty('cause', cause);
        });
    });

    describe('invalid header values', () =>
    {
        it.each(['get', 'delete', 'head'] as const)('should reject without repeating the value for .%s(url)', async (operation) =>
        {
            const promise = http[operation](VALUES.URL, VALUES.INVALID_HEADERS);

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toHaveProperty('code', undefined);
            await expect(promise).rejects.toHaveProperty('message', 'Request failed');
            await expect(promise).rejects.toHaveProperty('cause', expect.any(TypeError));
        });

        it.each([
            ['post', 'a serialized', VALUES.OBJECT],
            ['put', 'a serialized', VALUES.OBJECT],
            ['patch', 'a serialized', VALUES.OBJECT],
            ['post', 'an unchanged', VALUES.TEXT],
            ['put', 'an unchanged', VALUES.TEXT],
            ['patch', 'an unchanged', VALUES.TEXT]
        ] as const)('should reject without repeating the value for .%s(url, body) with %s body', async (operation, _, body) =>
        {
            const promise = http[operation](VALUES.URL, body, VALUES.INVALID_HEADERS);

            await expect(promise).rejects.toThrow(RequestFailed);
            await expect(promise).rejects.toHaveProperty('code', undefined);
            await expect(promise).rejects.toHaveProperty('message', 'Request failed');
            await expect(promise).rejects.toHaveProperty('cause', expect.any(TypeError));
        });
    });

    describe.each(['post', 'put', 'patch'] as const)('.%s(url, body) serialization', (operation) =>
    {
        it('should pass serialization errors through unchanged', async () =>
        {
            const promise = http[operation](VALUES.URL, FACTORIES.createCircularObject());

            await expect(promise).rejects.toThrow(TypeError);
            expect(fetch).not.toHaveBeenCalled();
        });
    });
});
