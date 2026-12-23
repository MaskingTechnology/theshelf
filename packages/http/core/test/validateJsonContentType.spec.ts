
import { describe, expect, it } from 'vitest';

import { RequestFailed } from '../src/index.js';
import validateJsonContentType from '../src/utils/validateJsonContentType.js';

import { VALUES } from './fixtures/index.js';

describe('validateJsonContentType', () =>
{
    it.each(VALUES.JSON_CONTENT_TYPES)('should accept "%s"', (contentType) =>
    {
        expect(() => { validateJsonContentType(contentType); }).not.toThrow();
    });

    it.each(VALUES.OTHER_CONTENT_TYPES)('should refuse "%s"', (contentType) =>
    {
        expect(() => { validateJsonContentType(contentType); }).toThrow(RequestFailed);
    });

    it('should name the refused content type in the cause', () =>
    {
        const execute = () => { validateJsonContentType(VALUES.CONTENT_TYPES.XML); };

        expect(execute).toThrow(new RequestFailed(undefined, { cause: VALUES.XML_CONTENT_TYPE_ERROR }));
    });
});
