
import { describe, expect, it } from 'vitest';

import { RequestFailed } from '../src/index.js';
import validateHeaders from '../src/utils/validateHeaders.js';

import { VALUES } from './fixtures/index.js';

describe('validateHeaders', () =>
{
    it.each([
        ['valid headers', VALUES.HEADERS],
        ['no headers', undefined]
    ])('should accept %s', (_, headers) =>
    {
        expect(() => { validateHeaders(headers); }).not.toThrow();
    });

    it('should refuse an invalid header without repeating its value', () =>
    {
        const execute = () => { validateHeaders(VALUES.INVALID_HEADERS); };

        expect(execute).toThrow(RequestFailed);
        expect(execute).toThrow(expect.objectContaining({ message: 'Request failed', cause: expect.any(TypeError) }));
    });
});
