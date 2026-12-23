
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
    ])('should keep %s and the headers unchanged', (_, body) =>
    {
        const request = createRequest(body, VALUES.XML_HEADERS);

        expect(request.body).toBe(body);
        expect(request.headers).toBe(VALUES.XML_HEADERS);
    });

    it.each([
        ['objects', VALUES.OBJECT, VALUES.OBJECT_JSON],
        ['arrays', [1, 2], '[1,2]'],
        ['numbers', 1, '1'],
        ['booleans', false, 'false'],
        ['null', null, 'null']
    ])('should serialize %s with JSON headers', (_, body, json) =>
    {
        const request = createRequest(body, VALUES.HEADERS);

        expect(request).toEqual({ body: json, headers: VALUES.PREPARED_HEADERS });
    });

    it('should keep only the content type of the caller, whatever its casing', () =>
    {
        const request = createRequest(VALUES.OBJECT, { 'content-type': VALUES.CONTENT_TYPES.MERGE_PATCH });

        expect(request.headers).toEqual({ 'content-type': VALUES.CONTENT_TYPES.MERGE_PATCH });
    });

    it('should refuse a content type that is not JSON for a serialized body', () =>
    {
        const execute = () => createRequest(VALUES.OBJECT, VALUES.XML_HEADERS);

        expect(execute).toThrow(RequestFailed);
    });

    it('should not change the headers object of the caller', () =>
    {
        const headers = { ...VALUES.HEADERS };

        createRequest(VALUES.OBJECT, headers);

        expect(headers).toEqual(VALUES.HEADERS);
    });

    it.each([
        ['a native body', VALUES.TEXT],
        ['a serialized body', VALUES.OBJECT]
    ])('should include the signal and redirect mode with %s', (_, body) =>
    {
        const { signal } = new AbortController();

        const request = createRequest(body, VALUES.HEADERS, signal, RedirectModes.MANUAL);

        expect(request.signal).toBe(signal);
        expect(request.redirect).toBe(RedirectModes.MANUAL);
    });

    it('should pass serialization errors through unchanged', () =>
    {
        const execute = () => createRequest(FACTORIES.createCircularObject());

        expect(execute).toThrow(TypeError);
    });
});
