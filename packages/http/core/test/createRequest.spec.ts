
import { describe, expect, it } from 'vitest';

import { RedirectModes, RequestFailed } from '../src/index.js';
import createRequest from '../src/utils/createRequest.js';

import { FACTORIES, VALUES } from './fixtures/index.js';

describe('createRequest', () =>
{
    it.each([
        ['strings', VALUES.TEXT],
        ['form data', FACTORIES.createFormData()],
        ['URL search parameters', VALUES.SEARCH_PARAMS],
        ['blobs', VALUES.BLOB],
        ['array buffers', VALUES.ARRAY_BUFFER],
        ['typed arrays', VALUES.TYPED_ARRAY],
        ['buffers', VALUES.BUFFER],
        ['readable streams', FACTORIES.createStream()],
        ['undefined', undefined]
    ])('should return %s and the headers unchanged', (_, body) =>
    {
        const request = createRequest(body, VALUES.HEADERS);

        expect(request.body).toBe(body);
        expect(request.headers).toBe(VALUES.HEADERS);
    });

    it.each([
        ['objects', VALUES.OBJECT, VALUES.OBJECT_JSON],
        ['arrays', [1, 2], '[1,2]'],
        ['numbers', 1, '1'],
        ['booleans', false, 'false'],
        ['null', null, 'null']
    ])('should serialize %s with the JSON content type', (_, body, json) =>
    {
        const request = createRequest(body);

        expect(request).toEqual({ body: json, headers: { 'content-type': VALUES.CONTENT_TYPES.JSON } });
    });

    it.each([
        ['functions', () => VALUES.TEXT],
        ['symbols', Symbol(VALUES.TEXT)]
    ])('should return no body and the headers unchanged for %s', (_, body) =>
    {
        const request = createRequest(body, VALUES.HEADERS);

        expect(request.body).toBeUndefined();
        expect(request.headers).toBe(VALUES.HEADERS);
    });

    it.each(VALUES.CONTENT_TYPE_NAMES)('should keep only the content type of the caller given as %s', (name) =>
    {
        const request = createRequest(VALUES.OBJECT, { [name]: VALUES.CONTENT_TYPES.MERGE_PATCH });

        expect(request.headers).toEqual({ 'content-type': VALUES.CONTENT_TYPES.MERGE_PATCH });
    });

    it.each([
        ['no body', undefined],
        ['a native body', VALUES.TEXT],
        ['a serialized body', VALUES.OBJECT],
        ['a body that cannot be sent', () => VALUES.TEXT]
    ])('should include the signal and redirect mode with %s', (_, body) =>
    {
        const { signal } = new AbortController();

        const request = createRequest(body, VALUES.HEADERS, signal, RedirectModes.MANUAL);

        expect(request.signal).toBe(signal);
        expect(request.redirect).toBe(RedirectModes.MANUAL);
    });

    it('should refuse a content type that is not JSON for a serialized body', () =>
    {
        const execute = () => createRequest(VALUES.OBJECT, { 'Content-Type': VALUES.CONTENT_TYPES.XML });

        expect(execute).toThrow(RequestFailed);
    });

    it('should accept any content type for a string', () =>
    {
        const headers = { 'Content-Type': VALUES.CONTENT_TYPES.XML };

        const request = createRequest(VALUES.TEXT, headers);

        expect(request).toEqual({ body: VALUES.TEXT, headers });
    });

    it('should keep the other headers without changing the object of the caller', () =>
    {
        const headers = { ...VALUES.HEADERS };

        const request = createRequest(VALUES.OBJECT, headers);

        expect(request.headers).toEqual(VALUES.PREPARED_HEADERS);
        expect(headers).toEqual(VALUES.HEADERS);
    });

    it('should pass serialization errors through unchanged', () =>
    {
        const execute = () => createRequest(FACTORIES.createCircularObject());

        expect(execute).toThrow(TypeError);
    });
});
