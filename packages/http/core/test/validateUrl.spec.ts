
import { describe, expect, it } from 'vitest';

import { RequestFailed } from '../src/index.js';
import validateUrl from '../src/utils/validateUrl.js';

import { VALUES } from './fixtures/index.js';

describe('validateUrl', () =>
{
    it.each([VALUES.URL, VALUES.URL_WITH_HTTP, VALUES.URL_WITH_QUERY])('should accept %s', (url) =>
    {
        expect(() => { validateUrl(url); }).not.toThrow();
    });

    it.each(VALUES.URLS_WITH_OTHER_PROTOCOL)('should refuse the protocol of %s', (url) =>
    {
        expect(() => { validateUrl(url); }).toThrow(new RequestFailed(undefined, { cause: VALUES.PROTOCOL_ERROR }));
    });

    it.each([
        ['username', VALUES.URL_WITH_USERNAME],
        ['password', VALUES.URL_WITH_PASSWORD]
    ])('should refuse a %s', (_, url) =>
    {
        expect(() => { validateUrl(url); }).toThrow(new RequestFailed(undefined, { cause: VALUES.CREDENTIALS_ERROR }));
    });
});
